import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from '../src/utils/storeSummary.js';

const ok = data => ({ status: 'fulfilled', value: { data } });
const failed = { status: 'rejected' };
const products = (...counts) => ok(counts.map((remainingProduct, index) => ({ _id: String(index), remainingProduct })));

test('uses the full order count, not page length', () => {
  assert.equal(summarize(ok({ totalOrder: 52, data: [{}] }), failed).orders, 52);
});
test('low stock includes zero and five and lists sold out first', () => {
  const result = summarize(failed, products(6, 5, 0, 1));
  assert.equal(result.orders, null);
  assert.equal(result.products, 4);
  assert.equal(result.low, 3);
  assert.deepEqual(result.lowStock.map(p => p.remainingProduct), [0,1,5]);
});
test('invalid balances never become zero', () => {
  const result = summarize(failed, products(undefined, null, -1, 1.1, '3', 4));
  assert.equal(result.review, 5);
  assert.equal(result.low, 1);
});
test('true zero and unavailable are distinct', () => {
  assert.equal(summarize(ok({ totalOrder: 0 }), failed).orders, 0);
  assert.equal(summarize(failed, products()).low, 0);
  assert.equal(summarize(failed, failed).low, null);
  assert.equal(summarize(ok({totalOrder: -1}), ok([{}])).products, null);
});
