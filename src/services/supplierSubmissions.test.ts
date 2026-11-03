import { it } from 'node:test';
import assert from 'node:assert/strict';
import { submissionSchema, reviewSchema } from './supplierSubmissions';
const listing = { kind: 'equipment', name: 'Solar module', category: 'Solar Panel', description: 'A solar module for rooftop installation.', price: 15000, stock: 4 };
it('validates supplier details and excludes caller-controlled ownership and approval fields', () => {
  const parsed = submissionSchema.parse({ ...listing, supplierId: 'another-user', companyId: 'another-company', status: 'approved', productId: 'existing-product' });
  assert.equal('status' in parsed, false);
  assert.equal('supplierId' in parsed, false);
  assert.equal('companyId' in parsed, false);
  assert.equal('productId' in parsed, false);
  for (const extra of [{ price: -1 }, { stock: -1 }, { stock: 1.2 }, { image: 'javascript:alert(1)' }, { description: 'short' }]) assert.equal(submissionSchema.safeParse({ ...listing, ...extra }).success, false);
});
it('requires a system type for project package submissions', () => {
  assert.equal(submissionSchema.safeParse({ ...listing, kind: 'project' }).success, false);
  assert.equal(submissionSchema.safeParse({ ...listing, kind: 'project', projectType: 'hybrid' }).success, true);
});
it('accepts only explicit review decisions and requires rejection feedback', () => {
  assert.equal(reviewSchema.safeParse({ decision: 'approved' }).success, true);
  assert.equal(reviewSchema.safeParse({ decision: 'rejected', note: '' }).success, false);
  assert.equal(reviewSchema.safeParse({ decision: 'rejected', note: 'Missing technical details.' }).success, true);
  assert.equal(reviewSchema.safeParse({ decision: 'published' }).success, false);
});
