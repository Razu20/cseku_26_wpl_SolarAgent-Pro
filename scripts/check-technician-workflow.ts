/** Database-backed checks; all fixtures and changes are rolled back. */
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mock } from 'node:test';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db, pool } from '../src/db/client';
import { users, technicians, orders, existingWorks, technicianPayments } from '../src/db/schema';
import { signToken } from '../src/routes/auth';
import { GET, POST, PATCH, DELETE } from '../app/api/[...path]/route';
const rollback = new Error('verification_rollback'), marker = randomUUID();
const transaction = db.transaction.bind(db);
let fixtureId = '';
try {
  try {
    await transaction(async tx => {
      for (const key of ['select', 'insert', 'update', 'delete', 'transaction'] as const) mock.method(db, key, (tx[key] as any).bind(tx));
      const credentialVersion = createHash('sha256').update('workflow-verification').digest('hex');
      async function account(role: 'admin' | 'customer' | 'technician') {
        const [user] = await tx.insert(users).values({ email: `${randomUUID()}@example.invalid`, passwordHash: 'workflow-verification', role, isActive: true }).returning();
        return { ...user, token: signToken({ id: user.id, email: user.email, role, credentialVersion }) };
      }
      const admin = await account('admin'), customer = await account('customer'), other = await account('customer'), techUser = await account('technician'), otherTechUser = await account('technician');
      fixtureId = techUser.id;
      const [tech] = await tx.insert(technicians).values({ userId: techUser.id, name: 'Verification Technician', email: techUser.email, contactNumber: '01700000000', availability: 'available', active: true, activeJobs: 0, completedJobs: 0 }).returning();
      await tx.insert(technicians).values({ userId: otherTechUser.id, name: 'Other Technician', email: otherTechUser.email, contactNumber: '01700000000', availability: 'available', active: true });
      async function order(userId: string) { const [created] = await tx.insert(orders).values({ orderNumber: `TEST-${randomUUID()}`, userId, customerName: 'Verification Customer', contactNumber: '01700000000', division: 'Khulna', district: 'Khulna', upazila: 'Khulna', village: 'Test area', configuration: {}, estimate: {}, pricing: {}, totalAmount: '100000', status: 'submitted' }).returning(); return created; }
      const first = await order(customer.id), second = await order(other.id);
      async function request(method: string, path: string, token?: string, body?: any) {
        return ({ GET, POST, PATCH, DELETE }[method]!)(new NextRequest(`http://localhost/api${path}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }) }));
      }
      async function expect(method: string, path: string, token: string | undefined, body: any, status: number) { const response = await request(method, path, token, body); assert.equal(response.status, status, `${method} ${path}: ${await response.clone().text()}`); return response.status === 204 ? {} : response.json(); }
      const work = { title: `Work ${marker}`, description: 'A completed rooftop solar installation with commissioning checks.', location: 'Khulna', projectType: 'solar', image: 'https://example.com/work.jpg', capacity: '10 kWp', completedOn: '2026-10-01', published: false, sortOrder: 2 };
      await expect('POST', '/admin/works', customer.token, work, 403);
      const draft = (await expect('POST', '/admin/works', admin.token, work, 201)).work;
      assert.ok(!(await expect('GET', '/works', undefined, undefined, 200)).works.some((row: any) => row.id === draft.id));
      await expect('PATCH', `/admin/works/${draft.id}`, admin.token, { published: true, title: 'Published verification work' }, 200);
      assert.ok((await expect('GET', '/works', undefined, undefined, 200)).works.some((row: any) => row.id === draft.id && row.title === 'Published verification work'));
      await expect('PATCH', `/admin/works/${draft.id}`, admin.token, { published: false }, 200);
      assert.ok(!(await expect('GET', '/works', undefined, undefined, 200)).works.some((row: any) => row.id === draft.id));
      await expect('DELETE', `/admin/works/${draft.id}`, admin.token, undefined, 200);
      await expect('PATCH', `/admin/orders/${first.id}`, customer.token, { technicianId: tech.id }, 403);
      await expect('PATCH', `/admin/orders/${first.id}`, admin.token, { technicianId: tech.id, scheduledDate: '2026-11-01' }, 200);
      let [storedTech] = await tx.select().from(technicians).where(eq(technicians.id, tech.id));
      assert.equal(storedTech.availability, 'busy'); assert.equal(storedTech.activeJobs, 1);
      const dashboard = await expect('GET', '/technician/dashboard', techUser.token, undefined, 200);
      assert.ok(dashboard.recentJobs.some((job: any) => job.id === first.id)); assert.equal(dashboard.profile.availability, 'busy');
      await expect('POST', '/admin/assign-technician', admin.token, { orderId: second.id, technicianId: tech.id, scheduledDate: '2027-01-01' }, 409);
      await expect('PATCH', `/admin/orders/${second.id}`, admin.token, { technicianId: tech.id }, 409);
      const manual = { customerName: 'Manual verification', contactNumber: '01700000000', division: 'Khulna', district: 'Khulna', upazila: 'Khulna', village: 'Test area', totalAmount: 100000, technicianId: tech.id };
      await expect('POST', '/admin/orders', admin.token, manual, 409);
      await expect('DELETE', `/admin/orders/${first.id}`, admin.token, undefined, 409);
      await expect('POST', `/orders/${first.id}/feedback`, customer.token, { rating: 5, feedback: 'Great installation work.' }, 409);
      await expect('PATCH', `/technician/jobs/${first.id}/status`, otherTechUser.token, { status: 'installation_in_progress' }, 403);
      await expect('PATCH', `/technician/jobs/${first.id}/status`, techUser.token, { status: 'installation_in_progress' }, 200);
      await expect('PATCH', `/admin/orders/${first.id}`, admin.token, { technicianId: null }, 409);
      await expect('PATCH', `/technician/jobs/${first.id}/status`, techUser.token, { status: 'completed' }, 400);
      const completionNotes = 'Installation complete. Electrical checks and customer handover performed.';
      await expect('PATCH', `/technician/jobs/${first.id}/status`, techUser.token, { status: 'completed', completionNotes }, 200);
      await expect('PATCH', `/technician/jobs/${first.id}/status`, techUser.token, { status: 'completed', completionNotes }, 200);
      assert.equal((await tx.select().from(technicianPayments).where(eq(technicianPayments.orderId, first.id))).length, 1);
      [storedTech] = await tx.select().from(technicians).where(eq(technicians.id, tech.id));
      assert.equal(storedTech.availability, 'available'); assert.equal(storedTech.activeJobs, 0); assert.equal(storedTech.completedJobs, 1);
      const feedback = { rating: 5, feedback: 'Professional and careful installation. The technician explained the system clearly.' };
      await expect('POST', `/orders/${first.id}/feedback`, other.token, feedback, 404);
      await expect('POST', `/orders/${first.id}/feedback`, techUser.token, feedback, 403);
      await expect('POST', `/orders/${first.id}/feedback`, customer.token, feedback, 201);
      await expect('POST', `/orders/${first.id}/feedback`, customer.token, feedback, 409);
      const report = await expect('GET', `/orders/${first.id}/feedback`, techUser.token, undefined, 200);
      assert.equal(report.completionFeedback, completionNotes); assert.equal(report.review.rating, 5);
      assert.equal((await tx.select().from(technicians).where(eq(technicians.id, tech.id)))[0].rating, '5.00');
      await expect('GET', `/orders/${first.id}/feedback`, other.token, undefined, 403);
      await expect('POST', '/admin/assign-technician', admin.token, { orderId: second.id, technicianId: tech.id, scheduledDate: '2027-01-01' }, 200);
      await expect('POST', `/orders/${second.id}/cancel`, other.token, { reason: 'Verification cancellation' }, 200);
      assert.equal((await tx.select().from(technicians).where(eq(technicians.id, tech.id)))[0].availability, 'available');
      const manualOrder = (await expect('POST', '/admin/orders', admin.token, manual, 201)).order;
      assert.equal(manualOrder.status, 'assigned');
      assert.equal((await tx.select().from(technicians).where(eq(technicians.id, tech.id)))[0].availability, 'busy');
      console.log('PASS database: works publishing, all assignment paths, cross-date busy blocking, project ownership, completion report, single payout, customer review permissions, rating, cancellation release and reassignment.');
      mock.restoreAll(); throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal((await db.select().from(users).where(eq(users.id, fixtureId))).length, 0);
  assert.equal((await db.select().from(existingWorks).where(eq(existingWorks.title, `Work ${marker}`))).length, 0);
  console.log('PASS rollback: all verification records removed.');
} finally { mock.restoreAll(); await pool.end(); }
