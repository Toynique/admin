import test from 'node:test'
import assert from 'node:assert/strict'
import { briefing, forecast, patterns, riskyOrders, stockForecast, toFollowUp } from '../src/utils/insights.js'

const now = Date.parse('2027-01-02T06:00:00Z')
const ago = days => new Date(now - days * 86400000).toISOString()
const order = (extra) => ({ _id: 1, userId: 'a', createdAt: ago(1), currency: 'INR', currentOrderStatus: 'confirmed', paymentType: 'cod', paymentStatus: 'pending',
  totalproductPrice: 699, offerDiscount: 69, diliveryCharge: 0, product: [{ productName: 'Pixie', productQuantity: 1 }], address: { receiver: 'Asha', primaryNumber: '9876543210', pincode: 201304, country: { code: '+91' } }, ...extra })

test('a clean cash order is not flagged; a repeat canceller with a bad number is', () => {
  assert.deepEqual(riskyOrders([order()]), [])
  const bad = order({ _id: 2, userId: 'b', address: { primaryNumber: '1111111111', pincode: 20 } })
  const past = order({ _id: 3, userId: 'b', currentOrderStatus: 'cancelled' })
  assert.deepEqual(riskyOrders([bad, past])[0].reasons, ['1 earlier order cancelled', 'Phone number looks wrong', 'Pincode looks wrong'])
})

test('follow-up lists an unpaid checkout once, unless the buyer ordered afterwards', () => {
  const left = order({ paymentType: 'prepaid' })
  const list = toFollowUp([left, order({ _id: 2, paymentType: 'prepaid', createdAt: ago(2) })], now)
  assert.equal(list.length, 1)
  assert.match(list[0].whatsapp, /^https:\/\/wa\.me\/919876543210\?text=Hello%20Asha/)
  assert.equal(toFollowUp([left, order({ _id: 3, createdAt: ago(0) })], now).length, 0)
})

test('stock forecast follows the selling pace', () => {
  const sales = Array.from({ length: 30 }, (_, i) => order({ _id: i, createdAt: ago(i) }))
  const [item] = stockForecast(sales, [{ productName: 'Pixie', remainingProduct: 10 }, { productName: 'Bruno', remainingProduct: 1 }], now)
  assert.equal(item.name, 'Pixie')
  assert.ok(item.daysLeft >= 9 && item.daysLeft <= 11)
  assert.ok(item.reorder > 30)
})

test('nothing is forecast from too little, and quiet shops still get a briefing', () => {
  assert.equal(forecast([order()], now), null)
  const steady = Array.from({ length: 28 }, (_, i) => order({ _id: i, createdAt: ago(i + 0.5) }))
  assert.equal(forecast(steady, now).orders, 7)
  assert.deepEqual(patterns([order()]), [])
  assert.match(briefing({ orders: [], products: [] }, now)[0].text, /^No sales/)
  const [first] = briefing({ orders: [order()], products: [] }, now)
  assert.equal(first.tone, 'urgent')
  assert.equal(first.to, '/dashboard/orders')
})
