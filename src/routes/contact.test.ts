import { it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { POST } from '../../app/api/contact/route';

it('rejects invalid public enquiries before database access', async () => {
  for (const body of ['{', '{}', JSON.stringify({ name: 'Test', email: 'bad', phone: '12', message: 'short' })]) {
    const response = await POST(new NextRequest('http://localhost/api/contact', { method: 'POST', body }));
    assert.equal(response.status, 400);
  }
});
it('rejects cross-origin and oversized public enquiries', async () => {
  const crossOrigin = await POST(new NextRequest('http://localhost/api/contact', { method: 'POST', body: '{}', headers: { origin: 'https://example.invalid' } }));
  assert.equal(crossOrigin.status, 403);
  const oversized = await POST(new NextRequest('http://localhost/api/contact', { method: 'POST', body: JSON.stringify({ message: 'x'.repeat(17000) }) }));
  assert.equal(oversized.status, 413);
});
