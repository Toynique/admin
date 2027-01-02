// Advice worked out from the shop's own orders and stock. Fixed rules, so every line can be explained.
// The tests run this file in Node, which needs the extension.
// eslint-disable-next-line import/extensions
import { orderPaise } from './orderBill.js'
// eslint-disable-next-line import/extensions
import { isLostSale, isReturned } from './returns.js'

const DAY = 86400000
const IST = 5.5 * 3600000
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const PARTS = ['Night (12–6 am)', 'Morning (6 am–12)', 'Afternoon (12–6 pm)', 'Evening (6 pm–12)']

const time = order => new Date(order.createdAt).getTime()
const cancelled = order => order.currentOrderStatus === 'cancelled'
const unpaid = order => order.paymentType === 'prepaid' && order.paymentStatus !== 'success'
const isSale = order => !cancelled(order) && !unpaid(order) && !isLostSale(order)
const total = list => list.reduce((sum, order) => sum + (orderPaise(order) ?? 0), 0)
const quantity = line => {
  const count = Number(line?.productQuantity ?? line?.quantity)
  return Number.isSafeInteger(count) && count > 0 ? count : 0
}
const units = order => (order.product || []).reduce((n, line) => n + quantity(line), 0)
const rupees = paise => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`
const many = (count, one, more) => `${count} ${count === 1 ? one : more}`
const phoneOf = order => String(order.address?.primaryNumber || '').replace(/\D/g, '')
const indian = order => (order.address?.country?.code || '+91') === '+91'
// The same buyer may use another account, so the phone number counts too.
const samePerson = (a, b) => Boolean((a.userId && a.userId === b.userId) || (phoneOf(a) && phoneOf(a) === phoneOf(b)))

// Cash on delivery orders worth a phone call before they are packed. A flag is a reason to check, not proof.
export function riskyOrders(orders) {
  return orders.filter(order => order.paymentType === 'cod' && ['pending', 'confirmed', 'processing'].includes(order.currentOrderStatus)).map(order => {
    const others = orders.filter(other => other !== order && samePerson(order, other))
    const reasons = []
    const earlier = others.filter(cancelled).length
    if (earlier) reasons.push(`${many(earlier, 'earlier order', 'earlier orders')} cancelled`)
    const refused = others.filter(other => other.returned?.reason === 'refused').length
    if (refused) reasons.push(`${many(refused, 'parcel', 'parcels')} refused at the door before`)
    const open = others.filter(other => other.paymentType === 'cod' && ['pending', 'confirmed', 'processing'].includes(other.currentOrderStatus)).length
    if (open) reasons.push(`${many(open, 'other cash order', 'other cash orders')} still open`)
    if (units(order) >= 5) reasons.push(`${units(order)} toys in one cash order`)
    const phone = phoneOf(order)
    if (indian(order) && (!/^(91)?[6-9]\d{9}$/.test(phone) || /^(\d)\1+$/.test(phone))) reasons.push('Phone number looks wrong')
    if (indian(order) && !/^[1-9]\d{5}$/.test(String(order.address?.pincode || ''))) reasons.push('Pincode looks wrong')
    return { id: order._id, name: order.address?.receiver || 'Customer', reasons }
  }).filter(item => item.reasons.length).sort((a, b) => b.reasons.length - a.reasons.length)
}

// Online checkouts from the last week that were never paid, where the buyer has not ordered since.
export function toFollowUp(orders, now = Date.now()) {
  const found = []
  orders.filter(order => unpaid(order) && now - time(order) <= 7 * DAY).sort((a, b) => time(b) - time(a)).forEach(order => {
    if (orders.some(other => isSale(other) && samePerson(order, other) && time(other) >= time(order))) return
    if (found.some(item => samePerson(item.order, order))) return
    const phone = phoneOf(order)
    const name = order.address?.receiver || 'there'
    const toys = (order.product || []).map(line => line.productName).filter(Boolean).join(', ')
    const text = `Hello ${name}, this is Toynique. We noticed your order${toys ? ` for ${toys}` : ''} was not completed. Can we help?`
    const number = indian(order) && phone.length === 10 ? `91${phone}` : `${String(order.address?.country?.code || '').replace(/\D/g, '')}${phone}`
    found.push({ order, id: order._id, name, phone, toys, whatsapp: phone.length >= 8 ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null })
  })
  return found
}

// How long each selling toy will last at the pace of the last 30 days.
export function stockForecast(orders, products, now = Date.now()) {
  const sales = orders.filter(isSale)
  if (!sales.length) return []
  const first = Math.min(...orders.map(time).filter(Number.isFinite))
  const days = Math.min(30, Math.max(7, Math.ceil((now - first) / DAY)))
  const sold = new Map()
  sales.filter(order => now - time(order) <= days * DAY).forEach(order => (order.product || []).forEach(line => sold.set(line.productName, (sold.get(line.productName) || 0) + quantity(line))))
  return products.filter(toy => Number.isSafeInteger(toy.remainingProduct) && toy.remainingProduct >= 0 && sold.get(toy.productName) >= 2).map(toy => {
    const pace = sold.get(toy.productName) / days
    return { name: toy.productName, left: toy.remainingProduct, perWeek: Math.round(pace * 70) / 10, daysLeft: Math.floor(toy.remainingProduct / pace), reorder: Math.max(0, Math.ceil(pace * 45) - toy.remainingProduct) }
  }).filter(item => item.daysLeft <= 45).sort((a, b) => a.daysLeft - b.daysLeft)
}

// Next week, weighting recent weeks more. Nothing is guessed until there is enough to go on.
export function forecast(orders, now = Date.now()) {
  const sales = orders.filter(isSale)
  const recent = sales.filter(order => now - time(order) < 28 * DAY)
  const old = sales.some(order => now - time(order) >= 21 * DAY)
  if (recent.length < 10 || !old) return null
  const weeks = [3, 2, 1, 0].map(back => recent.filter(order => Math.floor((now - time(order)) / (7 * DAY)) === back))
  const weigh = value => weeks.reduce((sum, week, i) => sum + value(week) * (i + 1), 0) / 10
  return { sales: Math.round(weigh(total)), orders: Math.round(weigh(week => week.length)) }
}

export function patterns(orders) {
  const sales = orders.filter(isSale)
  const out = []
  if (sales.length >= 20) {
    const count = keyOf => sales.reduce((map, order) => map.set(keyOf(new Date(time(order) + IST)), (map.get(keyOf(new Date(time(order) + IST))) || 0) + 1), new Map())
    const top = map => [...map].sort((a, b) => b[1] - a[1])[0]
    const day = top(count(date => date.getUTCDay()))
    const part = top(count(date => Math.floor(date.getUTCHours() / 6)))
    out.push(`${WEEKDAYS[day[0]]} is your busiest day (${day[1]} of ${sales.length} orders).`)
    out.push(`${PARTS[part[0]]} brings the most orders. Post offers and reply to messages then.`)
  }
  const rate = type => {
    const list = orders.filter(order => order.paymentType === type && !unpaid(order))
    return list.length >= 10 ? Math.round((list.filter(cancelled).length / list.length) * 100) : null
  }
  const cod = rate('cod')
  const prepaid = rate('prepaid')
  if (cod !== null && prepaid !== null) out.push(`Cancelled: ${cod}% of cash on delivery orders, ${prepaid}% of paid online orders.${cod >= prepaid + 10 ? ' A small discount for paying online could help.' : ''}`)
  const pairs = new Map()
  sales.forEach(order => {
    const names = [...new Set((order.product || []).map(line => line.productName).filter(Boolean))].sort()
    names.forEach((a, i) => names.slice(i + 1).forEach(b => pairs.set(`${a} and ${b}`, (pairs.get(`${a} and ${b}`) || 0) + 1)))
  })
  const pair = [...pairs].sort((a, b) => b[1] - a[1])[0]
  if (pair && pair[1] >= 2) out.push(`${pair[0]} were bought together ${pair[1]} times. Try selling them as a gift set.`)
  return out
}

// The day's position as short, actionable points: what it says, where to go and how urgent it is.
export function briefing({ orders, products }, now = Date.now()) {
  const points = []
  const point = (tone, text, to, cta) => points.push({ tone, text, to, cta })
  const sales = orders.filter(isSale)
  const waiting = sales.filter(order => order.currentOrderStatus === 'confirmed')
  if (waiting.length) {
    const age = Math.floor((now - Math.min(...waiting.map(time))) / DAY)
    point('urgent', `Accept ${many(waiting.length, 'order', 'orders')} first${age >= 1 ? `; the oldest has waited ${many(age, 'day', 'days')}` : ''}.`, '/dashboard/orders', 'Open orders')
  }
  const risky = riskyOrders(orders).length
  if (risky) point('warn', `Call the buyer on ${many(risky, 'cash order', 'cash orders')} before packing.`, '/dashboard/insights', 'See which')
  const unfinished = toFollowUp(orders, now).length
  if (unfinished) point('warn', `${many(unfinished, 'buyer', 'buyers')} did not finish paying this week.`, '/dashboard/insights', 'Follow up')
  const soon = stockForecast(orders, products || [], now).filter(item => item.daysLeft <= 14)
  if (soon.length) point('warn', soon[0].left ? `${soon[0].name} may sell out in about ${many(soon[0].daysLeft, 'day', 'days')}.` : `${soon[0].name} is sold out and was selling well.`, '/dashboard/inventory', 'Check stock')
  const week = sales.filter(order => now - time(order) < 7 * DAY)
  const before = sales.filter(order => now - time(order) >= 7 * DAY && now - time(order) < 14 * DAY)
  let change = ''
  if (total(before)) {
    const percent = Math.round(((total(week) - total(before)) / total(before)) * 100)
    change = percent ? `, ${percent > 0 ? 'up' : 'down'} ${Math.abs(percent)}% on the week before` : ', the same as the week before'
  }
  point('info', week.length ? `${rupees(total(week))} from ${many(week.length, 'order', 'orders')} in the last 7 days${change}.` : `No sales in the last 7 days${change}. A banner or a social post could help.`, '/dashboard/insights', 'See insights')
  return points
}

const since = (order, state) => {
  const entry = [...(order.orderStatus || [])].reverse().find(item => item?.status === state)
  const at = new Date(entry?.time || order.updatedAt || order.createdAt).getTime()
  return Number.isFinite(at) ? at : null
}
const LIMITS = { confirmed: [1, 'not accepted'], processing: [2, 'not dispatched'], dispatched: [7, 'not delivered'], 'out for delivery': [2, 'still out for delivery'] }

// Orders that have sat at one step for too long.
export function delayed(orders, now = Date.now()) {
  return orders.filter(order => isSale(order) && !isReturned(order) && LIMITS[order.currentOrderStatus]).map(order => {
    const [limit, what] = LIMITS[order.currentOrderStatus]
    const start = since(order, order.currentOrderStatus)
    const days = start === null ? 0 : Math.floor((now - start) / DAY)
    return { id: order._id, name: order.address?.receiver || 'Customer', what, days, late: days > limit }
  }).filter(item => item.late).sort((a, b) => b.days - a.days)
}

const toyIds = (order, products) => (order.product || []).map(line => products.find(toy => toy.productName === line.productName)?._id).filter(Boolean)

// Buyers whose toy arrived in the last 45 days and who have not reviewed it.
export function reviewRequests(orders, products, reviews, now = Date.now()) {
  const done = new Set(reviews.map(review => `${review.userId}|${review.productId}`))
  const asked = []
  return orders.filter(order => {
    if (order.currentOrderStatus !== 'delivered' || isReturned(order)) return false
    const at = since(order, 'delivered')
    if (at === null || now - at < 2 * DAY || now - at > 45 * DAY) return false
    const ids = toyIds(order, products)
    if (!ids.length || ids.some(id => done.has(`${order.userId}|${id}`))) return false
    if (asked.some(other => samePerson(other, order))) return false
    asked.push(order)
    return true
  }).map(order => {
    const phone = phoneOf(order)
    const name = order.address?.receiver || 'there'
    const text = `Hello ${name}, this is Toynique. We hope your new friend has settled in. Could you rate it under My Orders on toyniquetoys.com? Thank you.`
    const number = indian(order) && phone.length === 10 ? `91${phone}` : `${String(order.address?.country?.code || '').replace(/\D/g, '')}${phone}`
    return { id: order._id, name, toys: (order.product || []).map(line => line.productName).join(', '), whatsapp: phone.length >= 8 ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null }
  })
}

// One next step for every toy, the most pressing first.
export function toyScores(orders, products, reviews, now = Date.now()) {
  const sales = orders.filter(isSale)
  const soldIn = (name, from, to) => sales.filter(order => now - time(order) >= from * DAY && now - time(order) < to * DAY)
    .reduce((n, order) => n + (order.product || []).filter(line => line.productName === name).reduce((m, line) => m + quantity(line), 0), 0)
  return products.map(toy => {
    const sold = soldIn(toy.productName, 0, 30)
    const before = soldIn(toy.productName, 30, 60)
    const stars = reviews.filter(review => review.productId === toy._id && review.status === 'published').map(review => review.rating)
    const rating = stars.length ? Math.round((stars.reduce((a, b) => a + b, 0) / stars.length) * 10) / 10 : null
    let step = [5, 'Doing well. Keep it in stock.']
    if (toy.remainingProduct === 0) step = [1, sold || before ? 'Restock: it sells and there is none left.' : 'Sold out. Restock or hide it.']
    else if (sold && toy.remainingProduct <= sold / 2) step = [1, 'Restock soon: under two weeks of stock.']
    else if ((toy.images?.length || 0) < 3) step = [2, 'Add more photos.']
    else if (!sold) step = [3, 'No sale in 30 days: try a banner or a new first photo.']
    else if (before && sold < before / 2) step = [3, 'Sales have more than halved: feature it again.']
    else if (!stars.length) step = [4, 'Selling, but no review yet: ask buyers.']
    return { id: toy._id, name: toy.productName, sold, before, rating, left: toy.remainingProduct, rank: step[0], action: step[1] }
  }).sort((a, b) => a.rank - b.rank || b.sold - a.sold)
}
