import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { serialize, deserialize } from 'node:v8';
import assert from 'node:assert/strict';
import { PgDialect } from 'drizzle-orm/pg-core';
import { users, technicians, companies } from '../db/schema';
import { verifyPassword } from '../lib/password';
import { createTechnicianAccount, updateTechnicianAccount, createSupplierAccount, createTechnicianSchema, createSupplierSchema } from './professionalAccounts';

function fixture() {
  const records = new Map<any, any[]>([[users, []], [technicians, []], [companies, []]]);
  let failTable: any;
  const matching = (table: any, condition: any) => {
    const query = new PgDialect().sqlToQuery(condition);
    const key = query.sql.includes('"email"') ? 'email' : query.sql.includes('"role"') ? 'role' : 'id';
    return records.get(table)!.filter(row => row[key] === query.params[0]);
  };
  const tx: any = {
    select: () => ({ from: (table: any) => ({ where: (condition: any) => {
      const result = matching(table, condition);
      return { then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject), for: async () => result };
    } }) }),
    insert: (table: any) => ({ values: (values: any) => ({ returning: async () => {
      if (table === failTable) throw new Error('Insert failed');
      const row = { id: randomUUID(), ...values };
      records.get(table)!.push(row);
      return [row];
    } }) }),
    update: (table: any) => ({ set: (values: any) => ({ where: (condition: any) => {
      const rows = matching(table, condition);
      rows.forEach(row => Object.assign(row, values));
      return { then: (resolve: any, reject: any) => Promise.resolve(rows).then(resolve, reject), returning: async () => rows };
    } }) }),
  };
  const database = { transaction: async (work: any) => {
    const snapshots = new Map([...records].map(([table, rows]) => [table, deserialize(serialize(rows))]));
    try { return await work(tx); } catch (error) { snapshots.forEach((rows, table) => records.set(table, rows)); throw error; }
  } };
  return { records, database, fail: (table: any) => { failTable = table; } };
}
const technicianInput = () => createTechnicianSchema.parse({ name: 'Test Technician', email: 'TECH@example.com', contactNumber: '01700000000', password: 'StrongPassword123!', technicianTypeId: '' });

test('technician creation requires a password and stores a linked, hashed login', async () => {
  assert.equal(createTechnicianSchema.safeParse({ ...technicianInput(), password: undefined }).success, false);
  assert.equal(createTechnicianSchema.safeParse({ ...technicianInput(), password: 'short' }).success, false);
  const f = fixture();
  const result = await createTechnicianAccount(technicianInput(), f.database);
  const account = f.records.get(users)![0];
  assert.equal(account.email, 'tech@example.com');
  assert.equal(account.role, 'technician');
  assert.equal(result.technician.userId, account.id);
  assert.equal(result.technician.technicianTypeId, null);
  assert.ok(verifyPassword('StrongPassword123!', account.passwordHash));
  assert.ok(!JSON.stringify(result).includes('password'));
  await assert.rejects(createTechnicianAccount(technicianInput(), f.database), /already uses/);
  assert.equal(f.records.get(users)!.length, 1);
});

test('technician edits preserve passwords, support reset, and disable linked login', async () => {
  const f = fixture();
  const { technician } = await createTechnicianAccount(technicianInput(), f.database);
  const account = f.records.get(users)![0];
  const originalHash = account.passwordHash;
  await updateTechnicianAccount(technician.id, { name: 'Updated Name' }, f.database);
  assert.equal(account.passwordHash, originalHash);
  assert.equal(account.fullName, 'Updated Name');
  await updateTechnicianAccount(technician.id, { password: 'NewStrongPassword123!', active: false }, f.database);
  assert.ok(verifyPassword('NewStrongPassword123!', account.passwordHash));
  assert.equal(verifyPassword('StrongPassword123!', account.passwordHash), false);
  assert.equal(account.isActive, false);
});

test('legacy technicians can receive login credentials without taking over another account', async () => {
  const f = fixture();
  f.records.get(technicians)!.push({ id: 'legacy', email: 'legacy@example.com', name: 'Legacy Technician', contactNumber: '01700000000', active: true });
  await updateTechnicianAccount('legacy', { password: 'LegacyPassword123!' }, f.database);
  assert.equal(f.records.get(users)![0].role, 'technician');
  assert.equal(f.records.get(technicians)![0].userId, f.records.get(users)![0].id);
  f.records.get(users)!.push({ id: 'admin', email: 'admin@example.com', role: 'admin' });
  await assert.rejects(updateTechnicianAccount('legacy', { email: 'admin@example.com' }, f.database), /already uses/);
});

test('profile failure rolls back the newly created login', async () => {
  const f = fixture();
  f.fail(technicians);
  await assert.rejects(createTechnicianAccount(technicianInput(), f.database), /Insert failed/);
  assert.equal(f.records.get(users)!.length, 0);
});

test('supplier creation provisions a company and a private hashed login', async () => {
  const f = fixture();
  const input = createSupplierSchema.parse({ fullName: 'Supplier Owner', email: 'OWNER@example.com', password: 'SupplierPassword123!', contactNumber: '01800000000', companyName: 'Energy Supply' });
  const result = await createSupplierAccount(input, f.database);
  assert.equal(f.records.get(users)![0].role, 'supplier');
  assert.ok(verifyPassword(input.password!, f.records.get(users)![0].passwordHash));
  assert.match(result.supplier.company.contactInformation, /owner@example.com/);
  assert.ok(!JSON.stringify(result).includes('password'));
  assert.equal(createSupplierSchema.safeParse({ ...input, companyName: '' }).success, false);
  await assert.rejects(createSupplierAccount({ ...input, email: 'second@example.com', companyId: result.supplier.company.id }, f.database), /already has a supplier login/);
  assert.equal(f.records.get(users)!.length, 1);
});

test('supplier can link an existing company and company failures roll back accounts', async () => {
  const f = fixture();
  const id = randomUUID();
  f.records.get(companies)!.push({ id, name: 'Existing Company', contactInformation: 'Original phone' });
  const input = createSupplierSchema.parse({ fullName: 'Supplier Owner', email: 'supplier@example.com', password: 'SupplierPassword123!', contactNumber: '01800000000', companyId: id });
  const result = await createSupplierAccount(input, f.database);
  assert.equal(result.supplier.company.id, id);
  assert.match(result.supplier.company.contactInformation, /Original phone/);
  const failing = fixture();
  failing.fail(companies);
  await assert.rejects(createSupplierAccount({ ...input, companyId: undefined, companyName: 'New Company' }, failing.database), /Insert failed/);
  assert.equal(failing.records.get(users)!.length, 0);
});
