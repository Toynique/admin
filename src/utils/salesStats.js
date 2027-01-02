// Sales figures worked out from the order list the admin panel already reads.
// The tests run this file in Node, which needs the extension.
// eslint-disable-next-line import/extensions
import { orderPaise } from './orderBill.js'
// eslint-disable-next-line import/extensions
import { isLostSale } from './returns.js'

const DAY = 86400000
const IST = 5.5 * 3600000
// Days are counted on the Indian calendar, whatever the computer's own time zone is.
const dayNumber = value => Math.floor((new Date(value).getTime() + IST) / DAY)
const dayKey = number => new Date(number * DAY).toISOString().slice(0, 10)

const cancelled = order => order.currentOrderStatus === 'cancelled'
// An online order nobody paid for is an abandoned checkout, not a sale.
const unpaid = order => order.paymentType === 'prepaid' && order.paymentStatus !== 'success'
const isSale = order => !cancelled(order) && !unpaid(order) && !isLostSale(order)

const total = list => list.reduce((sum, order) => sum + (orderPaise(order) ?? 0), 0)
const quantity = line => {
  const count = Number(line?.productQuantity ?? line?.quantity)
  return Number.isSafeInteger(count) && count > 0 ? count : 0
}

function tally(list, keyOf, valueOf = () => 1) {
  const found = new Map()
  list.forEach(item => {
    const key = keyOf(item)
    if (key) found.set(key, (found.get(key) || 0) + valueOf(item))
  })
  return [...found].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

const tidy = text => String(text || '').trim().toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase())

function summary(list) {
  const sales = list.filter(isSale)
  const priced = sales.filter(order => orderPaise(order) !== null)
  return {
    sales: total(priced),
    orders: sales.length,
    average: priced.length ? Math.round(total(priced) / priced.length) : 0,
    toys: sales.reduce((sum, order) => sum + (order.product || []).reduce((n, line) => n + quantity(line), 0), 0),
  }
}

// days = 7, 30, 90, or 0 for everything since the first order.
export function salesStats(orders, days = 30, now = Date.now()) {
  const dated = orders.filter(order => !Number.isNaN(new Date(order.createdAt).getTime()))
  const today = dayNumber(now)
  const oldest = dated.reduce((min, order) => Math.min(min, dayNumber(order.createdAt)), today)
  const from = days ? today - days + 1 : oldest
  const inRange = dated.filter(order => dayNumber(order.createdAt) >= from && dayNumber(order.createdAt) <= today)
  const before = days ? dated.filter(order => { const d = dayNumber(order.createdAt); return d >= from - days && d < from }) : null
  const sales = inRange.filter(isSale)

  // One bar a day, or a week or more to a bar when the period is long.
  const span = today - from + 1
  const step = span <= 31 ? 1 : Math.ceil(span / 26)
  const trend = []
  for (let start = from; start <= today; start += step) {
    const end = Math.min(start + step - 1, today)
    const group = sales.filter(order => { const d = dayNumber(order.createdAt); return d >= start && d <= end })
    trend.push({ from: dayKey(start), to: dayKey(end), sales: total(group), orders: group.length })
  }

  const buyers = tally(sales, order => order.userId)
  const lines = sales.flatMap(order => order.product || [])
  return {
    now: summary(inRange),
    before: before && summary(before),
    trend,
    toys: tally(lines, line => line.productName, quantity),
    payment: tally(sales, order => ({ cod: 'Cash on delivery', prepaid: 'Paid online' })[order.paymentType]),
    status: tally(inRange.filter(order => !unpaid(order) || cancelled(order)), order => tidy(order.currentOrderStatus)),
    states: tally(sales, order => tidy(order.address?.state)),
    cities: tally(sales, order => tidy(order.address?.city)),
    customers: buyers.length,
    repeat: buyers.filter(buyer => buyer.value > 1).length,
    cancelled: inRange.filter(cancelled).length,
    abandoned: inRange.filter(order => unpaid(order) && !cancelled(order)).length,
    coupons: tally(sales.filter(order => order.couponCode), order => order.couponCode),
    couponDiscount: Math.round(sales.reduce((sum, order) => sum + (Number(order.couponDiscount) || 0), 0) * 100),
    unpriced: sales.filter(order => orderPaise(order) === null).length,
  }
}

// What is waiting for someone to act, oldest stage first.
export function waiting(orders) {
  const open = orders.filter(order => isSale(order))
  const at = (...states) => open.filter(order => states.includes(order.currentOrderStatus)).length
  return { accept: at('confirmed'), dispatch: at('processing'), deliver: at('dispatched', 'out for delivery') }
}

// A spreadsheet of orders. Names, phones, emails and street addresses are left out.
export function ordersCsv(orders) {
  // A cell starting with = + - @ would be run as a formula by a spreadsheet.
  const cell = value => { const text = String(value ?? ''); return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"` }
  const rows = orders.map(order => [order._id, order.createdAt ? dayKey(dayNumber(order.createdAt)) : '', order.currentOrderStatus, order.paymentType, order.paymentStatus,
    orderPaise(order) === null ? '' : (orderPaise(order) / 100).toFixed(2), order.couponCode, order.address?.city, order.address?.state,
    (order.product || []).map(line => `${line.productName} x${quantity(line)}`).join('; ')])
  return [['Order', 'Date', 'Status', 'Payment', 'Payment status', 'Amount (INR)', 'Coupon', 'City', 'State', 'Toys'], ...rows].map(row => row.map(cell).join(',')).join('\r\n')
}
