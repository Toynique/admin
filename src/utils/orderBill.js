const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

function amountPaise(order) {
  const parts = [order.totalproductPrice, order.offerDiscount, order.diliveryCharge]
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return null
  const amount = Math.round((parts[0] - parts[1] + parts[2]) * 100)
  return parts[1] <= parts[0] && Number.isSafeInteger(amount) ? amount : null
}

export function formatAmount(amount) {
  return Number.isSafeInteger(amount) ? money.format(amount / 100) : 'Unavailable'
}

// Reviewed legacy cart orders only. Never infer the currency of a new order.
const legacyCartOrders = new Set([
  100029, 100030, 100031, 100032, 100033, 100034,
  100035, 100036, 100076, 100077, 100081, 100082,
  100083, 100084, 100086, 100087, 100088, 100089,
  100090, 100091, 100092, 100105, 100108, 100109,
  100110, 100111, 100114, 100115, 100116, 100117,
  100118, 100119, 100123, 100124, 100125, 100126,
  100127, 100128,
])

export function inferredInr(order) {
  return order.currency === undefined && legacyCartOrders.has(order._id) &&
    order.address?.country?.code === '+91' && ['cod', 'prepaid'].includes(order.paymentType)
}

export function orderPaise(order) {
  return order.currency === 'INR' || inferredInr(order) ? amountPaise(order) : null
}

export function billLabel(order) {
  const amount = amountPaise(order)
  if (amount === null) return 'Unavailable'
  if (order.currency === 'INR') return formatAmount(amount)
  if (inferredInr(order)) return `${formatAmount(amount)}*`
  if (order.currency) return 'Unsupported currency'
  return `${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (currency missing)`
}
