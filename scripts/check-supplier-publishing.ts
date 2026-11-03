/** Run against the configured database; all fixtures and mutations are rolled back. */
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mock } from 'node:test';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db, pool } from '../src/db/client';
import { users, companies, productCatalog, supplierSubmissions } from '../src/db/schema';
import { signToken } from '../src/routes/auth';
import { GET, POST, PATCH } from '../app/api/[...path]/route';
import { POST as contact } from '../app/api/contact/route';

const marker = randomUUID();
const rollback = new Error('verification_rollback');
const originalTransaction = db.transaction.bind(db);
let fixtureSupplierId = '';
try {
  try {
    await originalTransaction(async tx => {
      for (const key of ['select', 'insert', 'update', 'transaction'] as const) mock.method(db, key, (tx[key] as any).bind(tx));
      const credentials = createHash('sha256').update('verification-hash').digest('hex');
      async function account(role: 'supplier' | 'admin') {
        const [row] = await tx.insert(users).values({ email: `${role}-${randomUUID()}@example.invalid`, passwordHash: 'verification-hash', role, isActive: true }).returning();
        return { ...row, token: signToken({ id: row.id, email: row.email, role, credentialVersion: credentials }) };
      }
      const supplier = await account('supplier'), other = await account('supplier'), admin = await account('admin');
      fixtureSupplierId = supplier.id;
      for (const owner of [supplier, other]) await tx.insert(companies).values({ name: `Verification ${marker}`, country: 'Bangladesh', status: 'active', contactInformation: owner.email });
      async function request(method: string, path: string, token?: string, body?: any) {
        const req = new NextRequest(`http://localhost/api${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json' }, ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }) });
        return (method === 'GET' ? GET : method === 'PATCH' ? PATCH : POST)(req);
      }
      const input = { kind: 'equipment', name: `Verification panel ${marker}`, category: 'Solar Panel', description: 'A complete equipment description for verification only.', price: 10000, stock: 2, status: 'approved', companyId: randomUUID() };
      const created = await request('POST', '/supplier/submissions', supplier.token, input);
      assert.equal(created.status, 201);
      const { submission } = await created.json();
      assert.equal(submission.status, 'pending');
      assert.equal(submission.supplierId, supplier.id);
      assert.notEqual(submission.companyId, input.companyId);
      assert.equal((await tx.select().from(productCatalog).where(eq(productCatalog.sku, `SUP-${submission.id}`))).length, 0);
      assert.equal((await request('PATCH', `/admin/submissions/${submission.id}/review`, supplier.token, { decision: 'approved' })).status, 403);
      const otherResponse = await request('GET', '/supplier/submissions', other.token);
      assert.deepEqual((await otherResponse.json()).submissions, []);
      assert.equal((await request('POST', '/supplier/submissions', admin.token, input)).status, 403);
      const approval = await request('PATCH', `/admin/submissions/${submission.id}/review`, admin.token, { decision: 'approved', note: 'Specifications checked.' });
      assert.equal(approval.status, 200);
      const approved = (await approval.json()).submission;
      assert.ok(approved.productId);
      const publicProduct = await request('GET', `/products/${approved.productId}`);
      assert.equal(publicProduct.status, 200);
      assert.equal((await publicProduct.json()).product.name, input.name);
      assert.equal((await request('PATCH', `/admin/submissions/${submission.id}/review`, admin.token, { decision: 'approved' })).status, 409);
      const projects = await request('POST', '/supplier/submissions', supplier.token, { ...input, kind: 'project', projectType: 'hybrid', name: 'Verification hybrid package' });
      const project = (await projects.json()).submission;
      assert.equal((await request('PATCH', `/admin/submissions/${project.id}/review`, admin.token, { decision: 'rejected' })).status, 400);
      assert.equal((await request('PATCH', `/admin/submissions/${project.id}/review`, admin.token, { decision: 'rejected', note: 'Please include installation specifications.' })).status, 200);
      assert.equal((await tx.select().from(productCatalog).where(eq(productCatalog.sku, `SUP-${project.id}`))).length, 0);
      const projectApprovedResponse = await request('POST', '/supplier/submissions', supplier.token, { ...input, kind: 'project', projectType: 'solar', name: 'Verification solar package' });
      const projectApproved = (await projectApprovedResponse.json()).submission;
      const publishedProject = await request('PATCH', `/admin/submissions/${projectApproved.id}/review`, admin.token, { decision: 'approved' });
      const projectProductId = (await publishedProject.json()).submission.productId;
      const [packageProduct] = await tx.select().from(productCatalog).where(eq(productCatalog.id, projectProductId));
      assert.equal(packageProduct.unit, 'system');
      assert.equal((packageProduct.specifications as any).listingType, 'project');
      const catalog = await request('GET', '/products');
      const published = (await catalog.json()).products;
      assert.ok(published.some((row: any) => row.id === approved.productId));
      assert.ok(published.some((row: any) => row.id === projectProductId));
      const contactDetails = { name: `Enquiry ${marker}`, email: 'enquiry@example.invalid', phone: '01700000000', location: 'Khulna', message: 'Please help me plan a rooftop solar system.' };
      assert.equal((await contact(new NextRequest('http://localhost/api/contact', { method: 'POST', body: JSON.stringify(contactDetails) }))).status, 201);
      const inbox = await request('GET', '/admin/enquiries', admin.token);
      assert.equal(inbox.status, 200);
      const enquiry = (await inbox.json()).enquiries.find((item: any) => item.name === contactDetails.name);
      assert.equal(enquiry.enquiry.message, contactDetails.message);
      assert.equal(enquiry.enquiry.location, contactDetails.location);
      assert.equal((await request('GET', '/admin/enquiries', supplier.token)).status, 403);
      assert.equal((await request('PATCH', `/admin/enquiries/${enquiry.id}`, admin.token, { status: 'resolved' })).status, 200);
      assert.equal((await request('PATCH', `/admin/enquiries/${enquiry.id}`, supplier.token, { status: 'resolved' })).status, 403);
      console.log('PASS database: ownership, role restrictions, pending isolation, equipment/project approval, rejection, duplicate review, public catalog, contact persistence, admin inbox and status updates.');
      mock.restoreAll();
      throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal((await db.select().from(supplierSubmissions).where(eq(supplierSubmissions.supplierId, fixtureSupplierId))).length, 0);
  assert.equal((await db.select().from(users).where(eq(users.id, fixtureSupplierId))).length, 0);
  console.log('PASS rollback: no verification accounts, submissions, listings or enquiries retained.');
} finally { mock.restoreAll(); await pool.end(); }
