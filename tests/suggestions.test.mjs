import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestions } from '../src/utils/suggestions.js'

const now = Date.parse('2027-01-02T06:00:00Z')

test('urgent items come first and each rule names what it found', () => {
  const items = suggestions({
    orders: [{ currentOrderStatus: 'confirmed', paymentType: 'cod', createdAt: '2026-12-30T00:00:00Z', product: [{ productName: 'Pixie' }] }],
    products: [{ _id: 'a', productName: 'Bruno', remainingProduct: 0, images: ['x'], description: '<p>Soft</p>' }],
    reviews: [{ status: 'pending', productId: 'a' }],
    reports: [{ status: 'open', kind: 'image', count: 2, page: '/', message: 'Picture did not load' }, { status: 'fixed', count: 9, message: 'zz-fixed-bug' }],
  }, now)
  assert.equal(items[0].level, 'high')
  assert.ok(items.some(item => item.title === 'Sold out: 1 toy' && item.why.startsWith('Bruno.')))
  assert.ok(items.some(item => item.title.startsWith('Fix: Picture')))
  assert.ok(!items.some(item => item.title.includes('zz-fixed-bug')))
})

test('an empty shop gets no suggestions', () => {
  assert.deepEqual(suggestions({}, now), [])
})
