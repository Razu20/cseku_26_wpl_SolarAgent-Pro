import { it } from 'node:test';
import assert from 'node:assert/strict';
import { getSiteIssue, getLoadIssue } from './customerPlanner';
const site = { division: 'Dhaka', district: 'Dhaka', upazila: 'Gulshan', village: 'Road 12' };
it('identifies the exact missing or inconsistent site field', () => {
  assert.equal(getSiteIssue({ ...site, village: '  ' }, 'solar', '500')?.field, 'planner-address');
  assert.equal(getSiteIssue({ ...site, district: 'Khulna' }, 'solar', '500')?.field, 'planner-district');
  assert.equal(getSiteIssue({ ...site, upazila: 'Unknown' }, 'solar', '500')?.field, 'planner-upazila');
  assert.equal(getSiteIssue(site, 'solar', '')?.field, 'planner-roof-area');
  assert.equal(getSiteIssue(site, 'solar', 'Infinity')?.field, 'planner-roof-area');
  assert.equal(getSiteIssue(site, 'solar', '500'), null);
  assert.equal(getSiteIssue(site, 'wind', ''), null);
});
it('directs an empty or invalid appliance list to the correct actionable control', () => {
  assert.equal(getLoadIssue([])?.field, 'planner-appliance');
  const load = { name: 'Fan', quantity: 1, dailyHours: 8, ratedPowerW: 75 };
  assert.equal(getLoadIssue([load]), null);
  assert.equal(getLoadIssue([{ ...load, quantity: 0 }])?.field, 'planner-quantity-0');
  assert.equal(getLoadIssue([{ ...load, quantity: 1.5 }])?.field, 'planner-quantity-0');
  assert.equal(getLoadIssue([{ ...load, dailyHours: 30 }])?.field, 'planner-hours-0');
  assert.equal(getLoadIssue([{ ...load, ratedPowerW: Number.NaN }])?.field, 'planner-appliance');
});
