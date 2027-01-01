import { shipmentText, watchShipment } from './shipmentMessages'

const conflictReasons = [
  'A cancelled order cannot be dispatched.',
  'Prepaid payment must be verified before this order can be fulfilled.',
  'The order must follow the correct fulfilment sequence.',
  'This order has incomplete stock reservation records and cannot be fulfilled.',
]

function failureText(response, dispatch) {
  const status = response?.status
  const message = response?.data?.message
  if (status === 400) return 'The server rejected the order reference or status. Refresh the list and check the order.'
  if (status === 401 && /cancelled/i.test(message)) return 'This order has been cancelled.'
  if (status === 401 || status === 403) return 'Check your administrator access and sign in again.'
  if (status === 404) return 'The order or update service could not be found. Refresh the list and check the order ID.'
  if (status === 409) return conflictReasons.includes(message) ? message : 'The update conflicts with the current order state. Check the latest order details.'
  const cause = status >= 500 ? 'The server reported an error.' : 'No valid confirmation was received.'
  return dispatch
    ? `${cause} Check the order history and customer notifications before retrying. A shipping message may already have been sent.`
    : `${cause} Check the order history before retrying.`
}

export default async function updateOrder(order, dispatch, send, dialog, refresh, tracking) {
  const orderId = order._id
  if (!Number.isSafeInteger(orderId) || orderId < 1 ||
      order.currentOrderStatus !== (dispatch ? 'processing' : 'confirmed')) {
    await dialog({ icon: 'warning', titleText: 'Check the order status', text: 'Refresh the list before changing this order.' })
    return
  }
  if (order.paymentReviewId) {
    await dialog({ icon: 'warning', titleText: `Payment review required for order #${orderId}`, text: 'Do not accept or dispatch this order until payment is reviewed.' })
    return
  }
  if (!(order.paymentType === 'cod' && ['pending', 'success'].includes(order.paymentStatus)) &&
      !(order.paymentType === 'prepaid' && order.paymentStatus === 'success')) {
    await dialog({ icon: 'warning', titleText: `Cannot ${dispatch ? 'dispatch' : 'accept'} order #${orderId}`, text: 'Check the payment method and payment status before shipping.' })
    return
  }
  const confirmation = await dialog({
    titleText: dispatch ? `Has the courier collected order #${orderId}?` : `Accept order #${orderId}?`,
    text: dispatch
      ? 'Confirm only if the parcel has left with the courier. The customer will see it as Shipped and may be emailed. You cannot undo this from the panel.'
      : 'This moves the order to Ready to Ship. The customer will see it as Being packed.',
    icon: 'warning',
    showCancelButton: true,
    focusCancel: true,
    cancelButtonText: 'Cancel',
    confirmButtonText: dispatch ? 'Yes, courier has it' : 'Accept Order',
  })
  if (!confirmation.isConfirmed) return

  let response
  try {
    response = await send(dispatch ? 'dispatch' : 'updateOrderStatus', {
      orderId, status: dispatch ? 'dispatched' : 'processing',
    })
  } catch (error) {
    response = error.response
  }
  refresh()
  const accepted = dispatch ? ['Success', 'Order was already dispatched.']
    : ['Order updated successfully', 'Order updated successfully.', 'Order already has this status.']
  if (response?.status !== 200 || !accepted.includes(response.data?.message)) {
    await dialog({
      icon: 'error',
      titleText: `${dispatch ? 'Dispatch' : 'Acceptance'} unconfirmed for order #${orderId}`,
      text: failureText(response, dispatch),
      confirmButtonText: 'Close',
    })
    return
  }
  const channels = dispatch && response.data.notifications
  if (channels) {
    let stop
    try {
      await dialog({
        icon: 'success',
        titleText: `Order #${orderId} marked as shipped`,
        text: shipmentText(channels),
        didOpen: () => {
          if (tracking) {
            stop = watchShipment(orderId, response.data.notificationStartedAt, channels, tracking.read,
              next => tracking.display(shipmentText(next)))
          }
        },
        willClose: () => stop?.(),
      })
    } finally {
      stop?.()
    }
    return
  }
  await dialog({
    icon: 'success',
    titleText: dispatch ? `Order #${orderId} marked as shipped` : `Order #${orderId} accepted`,
    text: response.data.message.includes('already') ? 'The order already had this status.' : 'The server confirmed the status update.',
  })
}
