// Says who cancelled. Orders cancelled before this was recorded are told apart by the standard reason.
export function cancelLabel(order) {
  const entry = [...(order?.orderStatus || [])].reverse().find(item => item?.status === 'cancelled')
  const reason = String(entry?.reason || '')
  if (entry?.by === 'store' || (!entry?.by && /\b(cancelled|rejected) by the shop\b/i.test(reason))) return 'Rejected by Store'
  if (entry?.by === 'customer' || (!entry?.by && reason === 'Customer cancelled order')) return 'Cancelled by customer'
  return 'Cancelled'
}
