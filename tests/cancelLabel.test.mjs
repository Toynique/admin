import test from 'node:test'
import assert from 'node:assert/strict'
import { cancelLabel } from '../src/utils/cancelLabel.js'

const order = entry => ({ orderStatus: [{ status: 'confirmed' }, { status: 'cancelled', ...entry }] })

test('says who cancelled', () => {
  assert.equal(cancelLabel(order({ by: 'store', reason: 'Out of stock' })), 'Rejected by Store')
  assert.equal(cancelLabel(order({ by: 'customer', reason: 'Cancelled by the shop' })), 'Cancelled by customer')
  assert.equal(cancelLabel(order({ reason: 'Cancelled by the shop' })), 'Rejected by Store')
  assert.equal(cancelLabel(order({ reason: 'Customer cancelled order' })), 'Cancelled by customer')
  assert.equal(cancelLabel(order({ reason: 'changed my mind' })), 'Cancelled')
})
