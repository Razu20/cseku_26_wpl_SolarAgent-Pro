import { it } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardPath, canOpenWorkspace } from './workspace';
import { findSupplierCompany, canShipPurchaseOrder } from './supplierAccess';

it('gives each account role its own dashboard and blocks other workspaces', () => {
  const dashboards = { admin: '/admin/dashboard', customer: '/customer', technician: '/technician', supplier: '/supplier' };
  for (const [role, path] of Object.entries(dashboards)) {
    assert.equal(dashboardPath(role), path);
    for (const [owner, target] of Object.entries(dashboards)) assert.equal(canOpenWorkspace(role, target), owner === role);
  }
  assert.equal(canOpenWorkspace('supplier', '/admin/products'), false);
});
it('matches only a unique whole supplier email without another-company fallback', () => {
  const companies = [{ id: 'a', contactInformation: '+880 / supplier@example.com' }, { id: 'b', contactInformation: 'other-supplier@example.com' }];
  assert.equal(findSupplierCompany(companies, 'SUPPLIER@example.com')?.id, 'a');
  assert.equal(findSupplierCompany(companies, 'missing@example.com'), undefined);
  assert.equal(findSupplierCompany(companies, 'lier@example.com'), undefined);
  assert.equal(findSupplierCompany(companies, ''), undefined);
  assert.equal(findSupplierCompany([...companies, companies[0]], 'supplier@example.com'), undefined);
});
it('allows suppliers to dispatch approved orders only', () => {
  assert.equal(canShipPurchaseOrder('approved'), true);
  for (const status of ['pending', 'shipped', 'delivered', 'cancelled', 'unknown']) assert.equal(canShipPurchaseOrder(status), false);
});

it('restricts all supplier publishing pages to supplier accounts', () => {
  for (const path of ['/supplier/add-equipment', '/supplier/add-project', '/supplier/submissions']) {
    assert.equal(canOpenWorkspace('supplier', path), true);
    for (const role of ['customer', 'technician', 'admin']) assert.equal(canOpenWorkspace(role, path), false);
  }
});
