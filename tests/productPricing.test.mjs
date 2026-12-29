import test from 'node:test';
import assert from 'node:assert/strict';
import { readPrice, savePrice, changePrice } from '../src/utils/productPricing.js';

const start = changePrice(readPrice(), 'mrp', '999');
const manual = changePrice(start, 'salePrice', '299');
const percent = changePrice(manual, 'discount', '30');
test('manual sale price survives save and reload without another offer', () => {
  assert.equal(manual.discount, '70.07');
  assert.deepEqual(savePrice(manual), { mrp: 999, salePrice: 299, discount: 0 });
  assert.equal(readPrice(savePrice(manual)).salePrice, '299');
});
test('discount sets sale price to nearest paise', () => {
  assert.equal(percent.salePrice, '699.3');
  assert.equal(changePrice(percent, 'discount', '12.55').salePrice, '873.63');
  assert.equal(changePrice(percent, 'discount', '0').salePrice, '999');
});
test('MRP keeps the last manually edited field', () => {
  assert.equal(changePrice(manual, 'mrp', '1000').discount, '70.1');
  assert.equal(changePrice(percent, 'mrp', '1000').salePrice, '700');
  const cleared = changePrice(percent, 'mrp', '');
  assert.equal(cleared.salePrice, '');
  assert.equal(changePrice(cleared, 'mrp', '200').salePrice, '140');
});
test('existing offers preserve the checkout amount and original fields', () => {
  const old = { mrp: 1900, salePrice: 1900, discount: 30 };
  assert.equal(readPrice(old).salePrice, '1330');
  assert.deepEqual(savePrice(readPrice(old)), old);
  assert.equal(readPrice({ ...old, salePrice: 999 }).salePrice, '699');
});
test('invalid prices cannot be submitted', () => {
  for (const value of ['', '0', '1000', '-2', '1.235']) {
    assert.equal(savePrice(changePrice(manual, 'salePrice', value)), null);
  }
  for (const value of ['', '101', '-1', '100']) {
    assert.equal(savePrice(changePrice(manual, 'discount', value)), null);
  }
});
