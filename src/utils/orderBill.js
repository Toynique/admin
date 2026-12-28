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

export function orderPaise(order) {
  return order.currency === 'INR' ? amountPaise(order) : null
}

export function billLabel(order) {
  const amount = amountPaise(order)
  if (amount === null) return 'Unavailable'
  if (order.currency === 'INR') return formatAmount(amount)
  if (order.currency) return 'Unsupported currency'
  return `${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (currency missing)`
}
