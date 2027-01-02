import test from 'node:test'
import assert from 'node:assert/strict'
import { matchQuestion, QUESTIONS } from '../src/utils/ask.js'
import { delayed, reviewRequests, toyScores } from '../src/utils/insights.js'

const now = Date.parse('2027-01-02T06:00:00Z')
const ago = days => new Date(now - days * 86400000).toISOString()
const order = (extra) => ({ _id: 1, userId: 'a', createdAt: ago(5), currency: 'INR', currentOrderStatus: 'delivered', paymentType: 'cod', totalproductPrice: 699, offerDiscount: 69, diliveryCharge: 0,
  orderStatus: [{ status: 'delivered', time: ago(3) }], product: [{ productName: 'Pixie', productQuantity: 1 }], address: { receiver: 'Asha', primaryNumber: '9876543210', city: 'noida', country: { code: '+91' } }, ...extra })
const toys = [{ _id: 'p', productName: 'Pixie', remainingProduct: 20, images: [1, 2, 3] }, { _id: 'b', productName: 'Bruno', remainingProduct: 0, images: [1, 2, 3] }]
const answer = (id, orders) => QUESTIONS.find(item => item.id === id).answer({ orders, products: toys }, now)

test('typed questions reach the right answer', () => {
  assert.equal(matchQuestion('what sold the most?').id, 'best')
  assert.equal(matchQuestion('Which toy is slow').id, 'slow')
  assert.equal(matchQuestion('xyz'), null)
  assert.equal(answer('best', [order()]), 'In the last 30 days: Pixie (1).')
  assert.equal(answer('slow', [order()]), 'No sale in 30 days: Bruno.')
  assert.equal(answer('where', [order()]), 'Top cities: Noida (1).')
})

test('late orders, review requests and toy steps', () => {
  const stuck = order({ _id: 2, currentOrderStatus: 'dispatched', orderStatus: [{ status: 'dispatched', time: ago(9) }] })
  assert.deepEqual(delayed([stuck, order()], now).map(item => [item.id, item.what, item.days]), [[2, 'not delivered', 9]])
  assert.equal(reviewRequests([order()], toys, [], now).length, 1)
  assert.equal(reviewRequests([order()], toys, [{ userId: 'a', productId: 'p' }], now).length, 0)
  assert.deepEqual(toyScores([order()], toys, [], now).map(item => [item.name, item.rank]), [['Bruno', 1], ['Pixie', 4]])
})
