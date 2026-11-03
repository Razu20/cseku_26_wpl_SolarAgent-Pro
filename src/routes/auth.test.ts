import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from './auth';
import { hashPassword, verifyPassword } from '../lib/password';
process.env.JWT_SECRET = 'test-only-secret-that-is-at-least-32-characters';
const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', email: 'test@example.com', role: 'customer' as const };
describe('authentication security', () => {
  it('validates signed tokens and rejects modified signatures', () => {
    const token = signToken(user);
    assert.equal(verifyToken(token)?.id, user.id);
    assert.equal(verifyToken(`${token.slice(0, -3)}xxx`), null);
    assert.equal(verifyToken('dev-token'), null);
  });
  it('rejects a tampered payload and malformed tokens', () => {
    const [header, , signature] = signToken(user).split('.');
    const admin = Buffer.from(JSON.stringify({ ...user, role: 'admin' })).toString('base64url');
    assert.equal(verifyToken(`${header}.${admin}.${signature}`), null);
    assert.equal(verifyToken('a.b.c'), null);
  });
  it('salts password hashes and verifies only the correct password', () => {
    const hash = hashPassword('LongExamplePassword!');
    assert.notEqual(hash, hashPassword('LongExamplePassword!'));
    assert.ok(verifyPassword('LongExamplePassword!', hash));
    assert.equal(verifyPassword('incorrect', hash), false);
    assert.equal(verifyPassword('incorrect', 'malformed'), false);
  });
});

describe('automatic account role on login', () => {
  it('authenticates every account role with email and password alone', async (t) => {
    const { db } = await import('../db/client');
    const { authRoutes } = await import('./auth');
    const { createResponse } = await import('../lib/router');
    let account: any;
    const password = 'LongExamplePassword!';
    const passwordHash = hashPassword(password);
    t.mock.method(db, 'select', () => ({ from: () => ({ where: async () => [account] }) }));
    for (const role of ['admin', 'customer', 'technician', 'supplier']) {
      account = { id: user.id, email: `${role}@example.com`, role, passwordHash, isActive: true };
      const response = createResponse();
      await authRoutes.dispatch({ method: 'POST', body: { email: account.email, password }, params: {}, query: {}, headers: {} }, response, '/login');
      assert.equal(response.response?.status, 200, role);
      const result = await response.response!.json();
      assert.equal(result.user.role, role);
      assert.equal(verifyToken(result.token)?.role, role);
    }
  });
  it('uses the stored role even if a caller supplies another role', async (t) => {
    const { db } = await import('../db/client');
    const { authRoutes } = await import('./auth');
    const { createResponse } = await import('../lib/router');
    const password = 'LongExamplePassword!';
    const account = { ...user, passwordHash: hashPassword(password), isActive: true };
    t.mock.method(db, 'select', () => ({ from: () => ({ where: async () => [account] }) }));
    const response = createResponse();
    await authRoutes.dispatch({ method: 'POST', body: { email: user.email, password, role: 'admin' }, params: {}, query: {}, headers: {} }, response, '/login');
    assert.equal(response.response?.status, 200);
    const result = await response.response!.json();
    assert.equal(result.user.role, 'customer');
    assert.equal(verifyToken(result.token)?.role, 'customer');
  });
  it('still rejects incorrect passwords and deactivated accounts', async (t) => {
    const { db } = await import('../db/client');
    const { authRoutes } = await import('./auth');
    const { createResponse } = await import('../lib/router');
    const password = 'LongExamplePassword!';
    const account = { ...user, role: 'admin', passwordHash: hashPassword(password), isActive: true };
    t.mock.method(db, 'select', () => ({ from: () => ({ where: async () => [account] }) }));
    const request = (password: string) => ({ method: 'POST', body: { email: user.email, password }, params: {}, query: {}, headers: {} });
    const incorrect = createResponse();
    await authRoutes.dispatch(request('IncorrectPassword!'), incorrect, '/login');
    assert.equal(incorrect.response?.status, 401);
    account.isActive = false;
    const inactive = createResponse();
    await authRoutes.dispatch(request(password), inactive, '/login');
    assert.equal(inactive.response?.status, 403);
  });
});
