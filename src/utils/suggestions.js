// Improvement ideas worked out from the shop's own records. Fixed rules, so each one can be explained.
const DAY = 86400000
const LEVEL = { high: 0, medium: 1, low: 2 }
const plain = html => String(html || '').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const names = list => {
  const all = list.map(item => item.productName)
  return all.length > 4 ? `${all.slice(0, 4).join(', ')} and ${all.length - 4} more` : all.join(', ')
}
const many = (count, one, more) => `${count} ${count === 1 ? one : more}`

const FIX = {
  crash: 'Open that page on the device shown, then send the error text to your developer.',
  request: 'Try the same step yourself. If it fails again, check that the server is running.',
  image: 'Upload the picture again for that toy or banner.',
  server: 'Send the error text to your developer; the server log has the detail.',
}

export function suggestions({ orders = [], products = [], reviews = [], reports = [] }, now = Date.now()) {
  const out = []
  const add = (level, area, title, why, to) => out.push({ level, area, title, why, to })
  const age = order => now - new Date(order.createdAt).getTime()
  const toys = (level, area, list, title, why) => { if (list.length) add(level, area, `${title}: ${many(list.length, 'toy', 'toys')}`, `${names(list)}. ${why}`, '/dashboard/products') }

  reports.filter(bug => bug.status === 'open').sort((a, b) => b.count - a.count).slice(0, 5)
    .forEach(bug => add(bug.count >= 5 || bug.kind === 'server' ? 'high' : 'medium', 'Bug', `Fix: ${bug.message}`, `Happened ${many(bug.count, 'time', 'times')} on ${bug.page}. ${FIX[bug.kind] || ''}`, '/dashboard/health'))

  const late = orders.filter(order => order.currentOrderStatus === 'confirmed' && !(order.paymentType === 'prepaid' && order.paymentStatus !== 'success') && age(order) > DAY)
  if (late.length) add('high', 'Orders', `${many(late.length, 'order has', 'orders have')} waited over a day to be accepted`, 'Accept or reject them so customers are not left waiting.', '/dashboard/orders')

  const month = orders.filter(order => age(order) <= 30 * DAY)
  const dropped = month.filter(order => order.paymentType === 'prepaid' && order.paymentStatus !== 'success' && order.currentOrderStatus !== 'cancelled')
  if (dropped.length >= 3) add('medium', 'Orders', `${dropped.length} online payments were not completed in 30 days`, 'Place a small test order to check the payment step on a phone.', '/dashboard/orders')
  const cancelled = month.filter(order => order.currentOrderStatus === 'cancelled').length
  if (month.length >= 10 && cancelled / month.length >= 0.15) add('medium', 'Orders', `${Math.round((cancelled / month.length) * 100)}% of the last 30 days' orders were cancelled`, 'Look for a pattern: delivery time, payment type or a particular city.', '/dashboard/orders')

  const waiting = reviews.filter(review => review.status === 'pending')
  if (waiting.length) add('medium', 'Trust', `${many(waiting.length, 'review is', 'reviews are')} waiting for approval`, 'Published reviews help new buyers decide.', '/dashboard/reviews')

  toys('high', 'Stock', products.filter(toy => toy.remainingProduct === 0), 'Sold out', 'Restock or tell buyers when they return.')
  toys('medium', 'Stock', products.filter(toy => toy.remainingProduct > 0 && toy.remainingProduct <= 5), 'Running low', 'Reorder before they sell out.')
  toys('medium', 'Toy pages', products.filter(toy => (toy.images?.length || 0) < 3), 'Add more photos', 'Show front, side, back and the toy being held for size.')
  toys('medium', 'Toy pages', products.filter(toy => plain(toy.description).length < 120), 'Write a fuller description', 'Say what it feels like, who it suits and how to care for it.')
  toys('low', 'Toy pages', products.filter(toy => !plain(toy.altTag)), 'Describe the main photo', 'Photo descriptions help search engines and screen readers.')
  toys('low', 'Shipping', products.filter(toy => !(toy.weight > 0)), 'Enter the packed weight', 'Courier booking needs it.')
  const reviewed = new Set(reviews.filter(review => review.status === 'published').map(review => review.productId))
  toys('low', 'Trust', products.filter(toy => !reviewed.has(toy._id)), 'No published review yet', 'Ask buyers to rate it under My Orders once delivered.')
  const sold = new Set(month.filter(order => order.currentOrderStatus !== 'cancelled').flatMap(order => (order.product || []).map(line => line.productName)))
  if (sold.size) toys('low', 'Sales', products.filter(toy => toy.remainingProduct > 0 && !sold.has(toy.productName)), 'Not sold in 30 days', 'Try a new first photo or feature it in a banner.')

  return out.sort((a, b) => LEVEL[a.level] - LEVEL[b.level])
}
