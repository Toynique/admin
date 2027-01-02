import test from 'node:test'
import assert from 'node:assert/strict'
import { riskyOrders } from '../src/utils/insights.js'
import { isLostSale } from '../src/utils/returns.js'

test('a refunded return is not a sale, a replacement is', () => {
  assert.equal(isLostSale({ returned: { at: 'x', resolution: 'refund' } }), true)
  assert.equal(isLostSale({ returned: { at: 'x', resolution: 'replacement' } }), false)
  assert.equal(isLostSale({}), false)
})

test('a buyer who refused a parcel is flagged on the next cash order', () => {
  const base = { userId: 'u', paymentType: 'cod', product: [], address: { primaryNumber: '9876543210', pincode: '201304' } }
  const [flag] = riskyOrders([{ ...base, _id: 1, currentOrderStatus: 'dispatched', returned: { reason: 'refused', at: 'x' } }, { ...base, _id: 2, currentOrderStatus: 'confirmed' }])
  assert.ok(flag.reasons.includes('1 parcel refused at the door before'))
})
