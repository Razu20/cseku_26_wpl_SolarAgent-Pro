import { it } from 'node:test';
import assert from 'node:assert/strict';
import { workSchema, technicianReviewSchema } from './worksFeedback';
const work = { title: 'Rooftop installation', description: 'A completed rooftop system with commissioning and customer handover.', location: 'Khulna', projectType: 'solar', image: 'https://example.com/work.jpg' };
it('keeps new existing works unpublished until the admin explicitly publishes them', () => {
  const parsed = workSchema.parse(work);
  assert.equal(parsed.published, false);
  assert.equal(parsed.sortOrder, 0);
  assert.equal(workSchema.partial().parse({ published: true }).published, true);
});
it('rejects incomplete showcases, unsafe image protocols and invalid project types', () => {
  for (const extra of [{ description: 'short' }, { image: 'javascript:alert(1)' }, { projectType: 'unknown' }, { sortOrder: -1 }]) assert.equal(workSchema.safeParse({ ...work, ...extra }).success, false);
});
it('requires a whole-number customer rating and meaningful written feedback', () => {
  assert.equal(technicianReviewSchema.safeParse({ rating: 5, feedback: 'Professional installation and helpful handover.' }).success, true);
  for (const rating of [0, 6, 2.5]) assert.equal(technicianReviewSchema.safeParse({ rating, feedback: 'Professional installation.' }).success, false);
  assert.equal(technicianReviewSchema.safeParse({ rating: 5, feedback: '  short  ' }).success, false);
});
