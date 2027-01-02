import test from 'node:test';
import assert from 'node:assert/strict';
import { lockedUntil, unlockLabel } from '../src/utils/fulfilment.js';
import { gstCsv } from '../src/utils/gstCsv.js';

test('buttons stay locked for 24 hours from ordering', () => {
  const order = { createdAt: '2027-01-04T16:00:00+05:30' };
  const at = new Date(order.createdAt).getTime();
  assert.match(unlockLabel(lockedUntil(order, at + 3600000)), /^Unlocks 5 Jan/);
  assert.equal(lockedUntil(order, at + 24 * 3600000 + 1), null);
  assert.equal(lockedUntil({}), null);
});
test('the report file shows rupees and cannot run as a formula', () => {
  const amounts = { taxable: -2381, cgst: -60, sgst: -59, igst: 0, total: -2500 };
  const csv = gstCsv({ rows: [{ type: 'Credit note', number: '=1+1', ...amounts }], totals: amounts });
  assert.match(csv, /"'=1\+1"/);
  assert.match(csv, /-23\.81,-0\.60,-0\.59,0\.00,-25\.00/);
});
