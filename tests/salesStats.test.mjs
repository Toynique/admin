import test from 'node:test'
import assert from 'node:assert/strict'
import { ordersCsv, salesStats, waiting } from '../src/utils/salesStats.js'

const now = Date.parse('2027-01-02T06:00:00Z')
const order = (extra) => ({ _id: 1, userId: 'a', createdAt: '2027-01-01T10:00:00Z', currency: 'INR', currentOrderStatus: 'confirmed', paymentType: 'cod', paymentStatus: 'pending',
  totalproductPrice: 699, offerDiscount: 69, diliveryCharge: 0, product: [{ productName: 'Pixie', productQuantity: 2 }], address: { state: 'uttar pradesh', city: 'noida' }, ...extra })

test('cancelled and unpaid online orders are not sales', () => {
  const stats = salesStats([order(), order({ currentOrderStatus: 'cancelled' }), order({ paymentType: 'prepaid' }), order({ paymentType: 'prepaid', paymentStatus: 'success', userId: 'b' })], 7, now)
  assert.equal(stats.now.orders, 2)
  assert.equal(stats.now.sales, 126000)
  assert.equal(stats.now.toys, 4)
  assert.equal(stats.cancelled, 1)
  assert.equal(stats.abandoned, 1)
  assert.deepEqual(stats.states, [{ label: 'Uttar Pradesh', value: 2 }])
})

test('days follow the Indian calendar and the earlier period is compared', () => {
  const lateNight = order({ createdAt: '2026-12-26T19:00:00Z' }) // already 27 December in India
  const earlier = order({ createdAt: '2026-12-22T10:00:00Z' })
  const stats = salesStats([lateNight, earlier], 7, now)
  assert.equal(stats.trend.length, 7)
  assert.equal(stats.trend[0].from, '2026-12-27')
  assert.equal(stats.trend[0].orders, 1)
  assert.equal(stats.before.orders, 1)
})

test('no orders gives empty figures, and long periods group the bars', () => {
  assert.equal(salesStats([], 0, now).now.orders, 0)
  assert.equal(salesStats([], 30, now).trend.length, 30)
  assert.ok(salesStats([], 90, now).trend.length <= 26)
})

test('an unreadable amount is counted as an order but not as money', () => {
  const stats = salesStats([order({ currency: undefined })], 7, now)
  assert.equal(stats.now.orders, 1)
  assert.equal(stats.now.sales, 0)
  assert.equal(stats.unpriced, 1)
})

test('waiting work is counted by stage, and the download cannot run formulas', () => {
  const list = [order(), order({ currentOrderStatus: 'processing' }), order({ currentOrderStatus: 'out for delivery' }), order({ currentOrderStatus: 'cancelled' })]
  assert.deepEqual(waiting(list), { accept: 1, dispatch: 1, deliver: 1 })
  const csv = ordersCsv([order({ address: { city: '=HYPERLINK("x")', state: 'UP' } })])
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`))
})
