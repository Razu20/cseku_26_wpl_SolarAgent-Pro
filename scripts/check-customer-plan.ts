/** Exercise the real planning API; all fixture orders and inventory changes roll back. */
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mock } from 'node:test';
import { NextRequest } from 'next/server';
import { db, pool } from '../src/db/client';
import { users } from '../src/db/schema';
import { GET, POST } from '../app/api/[...path]/route';
import { signToken } from '../src/routes/auth';
const transaction = db.transaction.bind(db), rollback = new Error('verification_rollback');
try {
  try {
    await transaction(async tx => {
      for (const key of ['select', 'insert', 'update', 'delete', 'transaction'] as const) mock.method(db, key, (tx[key] as any).bind(tx));
      const [customer] = await tx.insert(users).values({ email: `planner-${randomUUID()}@example.invalid`, passwordHash: 'verification-only', role: 'customer', fullName: 'Planner Verification', contactNumber: '01700000000', division: 'Dhaka', district: 'Dhaka', upazila: 'Gulshan', village: 'Verification area' }).returning();
      const token = signToken({ id: customer.id, email: customer.email, role: 'customer', credentialVersion: createHash('sha256').update(customer.passwordHash).digest('hex') });
      async function request(path: string, body?: any) { return (body ? POST : GET)(new NextRequest(`http://localhost/api${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })); }
      const appliances = await request('/renewable/appliances'), products = await request('/renewable/products');
      assert.equal(appliances.status, 200); assert.equal(products.status, 200);
      const applianceRows = (await appliances.json()).appliances, productRows = (await products.json()).products;
      console.log(`Catalog available: ${applianceRows.length} appliances, ${productRows.length} published products.`);
      const payload = { type: 'solar', location: { division: 'Dhaka', district: 'Dhaka', upazila: 'Gulshan', village: 'Verification area' }, configuration: { system: 'on-grid', rooftopType: 'concrete', rooftopAreaSqFt: 500, locationType: 'urban', towerHeightM: 18, terrainType: 'plain' }, appliances: [{ applianceId: 'custom-verification', name: 'Verification fan', ratedPowerW: 75, surgePowerW: 100, quantity: 2, dailyHours: 8 }] };
      const calculation = await request('/renewable/estimate', payload);
      assert.equal(calculation.status, 200, await calculation.clone().text());
      assert.ok(Number.isFinite((await calculation.json()).estimate.pricing.finalTotal));
      const order = await request('/renewable/requests', { ...payload, customerName: customer.fullName, contactNumber: customer.contactNumber, email: customer.email, paymentMethod: 'cod' });
      assert.equal(order.status, 201, await order.clone().text());
      assert.ok((await order.json()).order.id);
      console.log('PASS actual API: custom appliance calculation and pay-on-site order creation.');
      mock.restoreAll(); throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
} finally { mock.restoreAll(); await pool.end(); }
