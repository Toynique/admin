import test from 'node:test';
import assert from 'node:assert/strict';
import { lockedUntil, unlockLabel } from '../src/utils/fulfilment.js';

test('the ship button stays locked for 24 hours from ordering', () => {
  const order = { createdAt: '2027-01-04T16:00:00+05:30' };
  const at = new Date(order.createdAt).getTime();
  assert.match(unlockLabel(lockedUntil(order, at + 3600000)), /^Unlocks 5 Jan/);
  assert.equal(lockedUntil(order, at + 24 * 3600000 + 1), null);
  assert.equal(lockedUntil({}), null);
});
