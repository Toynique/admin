// Ready questions about the shop, answered by counting its own records. No outside service is used.
// The tests run this file in Node, which needs the extension.
// eslint-disable-next-line import/extensions
import { orderPaise } from './orderBill.js'

const DAY = 86400000
const isSale = order => order.currentOrderStatus !== 'cancelled' && !(order.paymentType === 'prepaid' && order.paymentStatus !== 'success')
const total = list => list.reduce((sum, order) => sum + (orderPaise(order) ?? 0), 0)
const rupees = paise => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`
const many = (count, one, more) => `${count} ${count === 1 ? one : more}`
const recent = (orders, now, from = 0, to = 30) => orders.filter(order => isSale(order) && now - new Date(order.createdAt).getTime() >= from * DAY && now - new Date(order.createdAt).getTime() < to * DAY)
const top = (map, count = 3) => [...map].sort((a, b) => b[1] - a[1]).slice(0, count)
const add = (map, key, value) => { if (key) map.set(key, (map.get(key) || 0) + value) }

function toyCounts(orders) {
  const found = new Map()
  orders.forEach(order => (order.product || []).forEach(line => add(found, line.productName, Number(line.productQuantity ?? line.quantity) || 0)))
  return found
}

export const QUESTIONS = [
  { id: 'best', ask: 'What sold best this month?', words: /best.?sell|sold (the )?(best|most)|popular|top toy/i,
    answer: ({ orders }, now) => { const found = top(toyCounts(recent(orders, now))); return found.length ? `In the last 30 days: ${found.map(([name, n]) => `${name} (${n})`).join(', ')}.` : 'No toy has sold in the last 30 days.' } },
  { id: 'slow', ask: 'Which toys are not selling?', words: /slow|not sell|unsold|worst|least/i,
    answer: ({ orders, products }, now) => { const sold = toyCounts(recent(orders, now)); const found = products.filter(toy => !sold.get(toy.productName)).map(toy => toy.productName); return found.length ? `No sale in 30 days: ${found.join(', ')}.` : 'Every toy sold at least once in 30 days.' } },
  { id: 'compare', ask: 'How is this month against last?', words: /month|compare|growth|sales|revenue|earn/i,
    answer: ({ orders }, now) => { const a = recent(orders, now); const b = recent(orders, now, 30, 60); return `Last 30 days: ${rupees(total(a))} from ${many(a.length, 'order', 'orders')}. The 30 days before: ${rupees(total(b))} from ${many(b.length, 'order', 'orders')}.` } },
  { id: 'people', ask: 'Who are my best customers?', words: /customer|buyer|loyal|who/i,
    answer: ({ orders }) => { const spent = new Map(); const names = new Map(); orders.filter(isSale).forEach(order => { add(spent, order.userId, orderPaise(order) ?? 0); if (order.address?.receiver) names.set(order.userId, order.address.receiver) }); const found = top(spent); return found.length ? `${found.map(([id, paise]) => `${names.get(id) || 'Customer'} (${rupees(paise)})`).join(', ')}.` : 'No sales yet.' } },
  { id: 'where', ask: 'Where do orders come from?', words: /where|city|state|location|region/i,
    answer: ({ orders }) => { const cities = new Map(); orders.filter(isSale).forEach(order => add(cities, String(order.address?.city || '').trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase()), 1)); const found = top(cities, 5); return found.length ? `Top cities: ${found.map(([city, n]) => `${city} (${n})`).join(', ')}.` : 'No sales yet.' } },
  { id: 'cash', ask: 'How much cash is still to be collected?', words: /cash|cod|collect|pending money|due/i,
    answer: ({ orders }) => { const open = orders.filter(order => isSale(order) && order.paymentType === 'cod' && order.currentOrderStatus !== 'delivered'); return open.length ? `${rupees(total(open))} across ${many(open.length, 'cash order', 'cash orders')} not yet delivered.` : 'No cash order is waiting for delivery.' } },
  { id: 'coupon', ask: 'Which coupons are being used?', words: /coupon|discount|offer|promo/i,
    answer: ({ orders }) => { const used = new Map(); orders.filter(isSale).forEach(order => add(used, order.couponCode, 1)); const found = top(used, 5); return found.length ? `${found.map(([code, n]) => `${code}: ${many(n, 'order', 'orders')}`).join(', ')}.` : 'No coupon has been used on a sale yet.' } },
]

// Finds the ready question closest to what was typed.
export function matchQuestion(text) {
  const typed = String(text || '').trim()
  return typed ? QUESTIONS.find(item => item.words.test(typed)) || null : null
}
