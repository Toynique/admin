import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, CircularProgress, Container, Stack, Typography } from '@mui/material';
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Url } from '../url/url';
import PageHead from '../components/page/PageHead';
import ReturnParcel from '../components/ReturnParcel';
import { isReturned, returnLabels } from '../utils/returns';

import { billLabel, inferredInr } from '../utils/orderBill';
import { currentChannels } from '../utils/shipmentMessages';
import { cancelLabel } from '../utils/cancelLabel';
import { riskyOrders } from '../utils/insights';

function matchesOrder(row, id) {
  return String(row?._id) === id && Array.isArray(row?.product) && row.product.every(item => item && typeof item === 'object')
}

async function readOrder(id, filters) {
  const path = `/api/order/admin/${encodeURIComponent(id)}`
  try {
    const { data } = await axios.get(`${Url}${path}`, { timeout: 15000 })
    if (matchesOrder(data, id)) return { data, fromList: false }
    if (typeof data !== 'string' || !/^\s*<(?:!doctype html|html)/i.test(data)) throw new Error('Invalid order response')
  } catch (err) {
    const { status, data } = err.response || {}
    if (status !== 404 || (data && typeof data !== 'string')) throw err
  }

  const { startDate = '', endDate = '', currentOrderStatus = 'all', page = 1, limit = 50 } = filters || {}
  const response = await axios.get(`${Url}/api/order/filterOrder`, {
    params: { startDate, endDate, currentOrderStatus, page, limit }, timeout: 15000,
  })
  const rows = response.data?.data
  const matches = Array.isArray(rows) ? rows.filter(row => matchesOrder(row, id)) : []
  if (matches.length !== 1) throw new Error('Order unavailable on this page')
  return { data: matches[0], fromList: true }
}

// Opens the server's GST invoice in a new tab, ready to print.
async function openInvoice(id) {
  const tab = window.open('', '_blank')
  try {
    const { data } = await axios.get(`${Url}/api/invoice/${id}`, { responseType: 'blob', timeout: 60000 })
    const url = window.URL.createObjectURL(data)
    if (tab) tab.location = url
    else Object.assign(document.createElement('a'), { href: url, download: `invoice-${id}.pdf` }).click()
  } catch (error) {
    tab?.close()
    const reply = error.response?.data
    const message = reply instanceof Blob ? await reply.text().then(JSON.parse).then(body => body.message).catch(() => '') : ''
    window.alert(message || 'Unable to open the invoice. Please try again.')
  }
}

// The steps after the courier collects a parcel. The server only accepts them in this order.
const NEXT_STEP = {
  dispatched: { status: 'out for delivery', label: 'Out for delivery' },
  'out for delivery': { status: 'delivered', label: 'Mark as delivered' },
}

const OrderView = () => {
  const { orderId } = useParams()
  const filters = useLocation().state?.orderFilters
  const [fromList, setFromList] = useState(false)
  const navigate = useNavigate()
  const productData = useSelector(d => d.product.data)
  const productAllData = Array.isArray(productData) ? productData : []
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [printing, setPrinting] = useState(false)
  const requestSequence = useRef(0)

  const productFind = (productID) => productAllData.find(val => val._id === productID)
  const orderFind = useCallback(async () => {
    requestSequence.current += 1
    const requestId = requestSequence.current
    if (!orderId) { setOrder(null); setError('Order reference is missing.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const response = await readOrder(orderId, filters)
      if (requestId !== requestSequence.current) return
      setFromList(response.fromList)
      setOrder(response.data)
    } catch (requestError) {
      if (requestId !== requestSequence.current) return
      setOrder(null)
      setError([401, 403].includes(requestError.response?.status) ? 'You need administrator access to view this order.' : 'Unable to verify this order. Refresh the orders list and open it again.')
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [orderId, filters])
  useEffect(() => {
    orderFind()
    return () => {
      requestSequence.current += 1
    }
  }, [orderFind])

  const [warnings, setWarnings] = useState([])
  useEffect(() => {
    let active = true
    setWarnings([])
    axios.get(`${Url}/api/order`, { timeout: 20000 })
      .then(({ data }) => { if (active && Array.isArray(data)) setWarnings(riskyOrders(data).find(item => String(item.id) === orderId)?.reasons || []) })
      .catch(() => {})
    return () => { active = false }
  }, [orderId])
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const advance = async step => {
    if (!window.confirm(`Order #${orderId}: ${step.label}? This cannot be undone.`)) return
    setSaving(true)
    try {
      await axios.put(`${Url}/api/order/dispatch`, { orderId: Number(orderId), status: step.status }, { timeout: 30000 })
    } catch (requestError) {
      window.alert(requestError.response?.data?.message || 'The update could not be confirmed. Check the status before trying again.')
    }
    await orderFind()
    setSaving(false)
  }

  const formatDate = value => {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
  }
  const formatTime = value => {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }
  if (loading) return <Container sx={{ py: 6 }}><Stack alignItems="center" spacing={2}><CircularProgress /><Typography>Loading order details…</Typography></Stack></Container>
  if (error || !order) return <Container sx={{ py: 4 }}><Alert severity="error" sx={{ mb: 2 }}>{error || 'Order not found.'}</Alert><Stack direction="row" spacing={2}><Button variant="contained" onClick={orderFind}>Retry</Button><Button onClick={() => navigate('/dashboard/orders')}>Back to orders</Button></Stack></Container>

  const shipmentHistory = order.dispatchNotifications
  const channels = currentChannels(shipmentHistory)
  const address = order.address || {}
  const countryCode = address.country?.code || ''
  const lines = Array.isArray(order.product) ? order.product : []
  const steps = Array.isArray(order.orderStatus) ? order.orderStatus : []
  const phones = [address.primaryNumber, address.secondaryNumber].filter(Boolean).map(number => `${countryCode} ${number}`).join(' / ')
  const label = [address.receiver, address.address, address.nearBy, [address.city, address.state, address.pincode].filter(Boolean).join(', '), phones && `Phone: ${phones}`].filter(Boolean).join('\n')
  const copyAddress = () => navigator.clipboard.writeText(label).then(() => setCopied(true)).catch(() => window.alert('The address could not be copied.'))
  const facts = rows => <dl className="tq-facts">{rows.filter(([, value]) => value).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>

  const sendRefund = async (to) => {
    let note = ''
    if (to === 'credits') {
      note = window.prompt(`Give ${owed} as Toynique Credits only if the customer asked for it. Credits cannot be withdrawn as cash. How did they ask? (for example: email of 2 January)`)
      if (!note?.trim()) return
    } else if (!window.confirm(`Send ${owed} to the original payment method? This cannot be undone.`)) return
    setSaving(true)
    try {
      const res = await axios.post(`${Url}/api/credits/send-refund`, { orderId: Number(orderId), to, note })
      if (res.data.started === false) window.alert(`The automatic refund failed. Refund ${owed} by hand, then mark it as sent.`)
      await orderFind()
    } catch (error) {
      window.alert(error.response?.data?.message || 'This could not be confirmed. Reload the order before trying again.')
    }
    setSaving(false)
  }

  const markRefundSent = async () => {
    const reference = window.prompt('Payment reference (UTR or Razorpay refund ID). The customer will be emailed.')
    if (!reference?.trim()) return
    try {
      await axios.post(`${Url}/api/credits/mark-paid`, { orderId: Number(orderId), reference })
      orderFind()
    } catch (error) {
      window.alert(error.response?.data?.message || 'This could not be saved. Please try again.')
    }
  }

  // Cash still to be collected after credits, and where any refund stands.
  const toCollect = (Math.round((order.totalproductPrice - (order.offerDiscount || 0) + (order.diliveryCharge || 0)) * 100) - (order.creditPaise || 0)) / 100
  const owed = order.refund?.amountPaise ? `₹${(order.refund.amountPaise / 100).toLocaleString('en-IN')}` : ''
  const refundNote = !order.refund?.status ? ''
    : order.refund.status === 'awaiting_admin' ? `Refund of ${owed} due. Nothing is sent until you choose below.`
    : order.refund.status === 'awaiting_choice' ? `Refund of ${owed} due. Waiting for the customer to choose where it goes.`
      : order.refund.status === 'paid' ? `Refund of ${owed} sent by hand. Reference ${order.refund.reference}.`
      : order.refund.status === 'credited' ? `Refund of ${owed} added to the customer’s Toynique Credits.`
        : order.refund.status === 'manual' ? `Send ${owed} by hand${order.refund.to === 'bank' ? ` to UPI ID ${order.refund.account}` : ': the automatic refund failed'}.`
          : `Refund of ${owed} to the original payment method: ${order.refund.status}.`

  return <Container maxWidth="xl">
    <PageHead title={`Order #${orderId}`} note={order.createdAt ? `Placed ${new Date(order.createdAt).toLocaleString('en-IN')}` : ''}>
      <Button onClick={() => navigate('/dashboard/orders')}>Back to orders</Button>
      {!isReturned(order) && NEXT_STEP[order.currentOrderStatus] && <Button variant="outlined" disabled={saving} onClick={() => advance(NEXT_STEP[order.currentOrderStatus])}>{NEXT_STEP[order.currentOrderStatus].label}</Button>}
      {!isReturned(order) && ['dispatched', 'out for delivery', 'delivered'].includes(order.currentOrderStatus) && <ReturnParcel order={order} onDone={orderFind} />}
      {['dispatched', 'out for delivery', 'delivered'].includes(order.currentOrderStatus) && <Button variant="contained" disabled={printing} onClick={async () => { setPrinting(true); await openInvoice(orderId); setPrinting(false) }}>{printing ? 'Preparing…' : 'Print invoice'}</Button>}
    </PageHead>
    {warnings.length > 0 && <Alert severity="warning" sx={{ mb: 2 }}>Call the buyer before packing: {warnings.join('; ')}.</Alert>}
    {isReturned(order) && <Alert severity="warning" sx={{ mb: 2 }}>Returned: {returnLabels[order.returned.reason] || order.returned.reason}. {order.returned.resolution === 'replacement' ? 'Send a replacement.' : `Refund ₹${(order.returned.refundPaise / 100).toLocaleString('en-IN')}.`}</Alert>}
    {refundNote && <Alert severity={order.refund.status === 'manual' ? 'error' : 'info'} sx={{ mb: 2 }}>{refundNote}</Alert>}
    {order.refund?.status === 'awaiting_admin' && <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: 'wrap' }}>
      <Button variant="contained" disabled={saving} onClick={() => sendRefund('original')}>Refund to original payment method</Button>
      <Button variant="outlined" disabled={saving} onClick={() => sendRefund('credits')}>Refund as Toynique Credits</Button>
    </Stack>}
    {order.refund?.status === 'manual' && <Button variant="outlined" sx={{ mb: 2 }} onClick={markRefundSent}>Mark refund as sent</Button>}
    {order.creditPaise > 0 && <Alert severity="warning" sx={{ mb: 2 }}>Toynique Credits used: ₹{(order.creditPaise / 100).toLocaleString('en-IN')}.{order.paymentType === 'cod' && ` Collect only ₹${toCollect.toLocaleString('en-IN')} in cash.`}</Alert>}
    {order.currentOrderStatus === 'cancelled' && (order.orderStatus || []).some(entry => entry.status === 'dispatched') && <Alert severity="error" sx={{ mb: 2 }}>Cancelled after dispatch. Ask the courier to bring the parcel back, and add the toys back to stock when they arrive.</Alert>}
    {!isReturned(order) && order.paymentReviewId && <Alert severity="warning" sx={{ mb: 2 }}>Payment needs review. Do not dispatch.</Alert>}
    {inferredInr(order) && <Alert severity="info" sx={{ mb: 2 }}>* INR inferred from legacy checkout records. The original order has no currency code.</Alert>}
    {fromList && <Alert severity="info" sx={{ mb: 2 }}>Showing the latest matching record from the orders list. The detail service is unavailable.</Alert>}
    <div className="tq-three">
      <div className="tq-panel"><h2>Payment</h2>{facts([['Total', billLabel(order)], ['Type', order.paymentType === 'cod' ? 'Cash on delivery' : 'Online'], ['Status', order.paymentStatus || '—'], ['Razorpay reference', order.paymentProvider === 'razorpay' ? order.razorpayPaymentId || order.razorpayOrderId || 'Awaiting payment' : '']])}</div>
      <div className="tq-panel"><h2>Deliver to</h2>{facts([['Receiver', address.receiver || '—'], ['Phone', phones || '—'], ['Address', address.address || '—'], ['Nearby', address.nearBy], ['City and state', [address.city, address.state].filter(Boolean).join(', ') || '—'], ['Pincode', address.pincode || '—']])}
        <button type="button" className="tq-btn" style={{ marginTop: 12 }} onClick={copyAddress}>{copied ? 'Address copied' : 'Copy address for courier'}</button></div>
      <div className="tq-panel"><h2>Progress</h2>
        {steps.length ? <ol className="tq-steps">{steps.map((status, index) => <li key={status._id || `${status.status}-${index}`}>{status.status === 'cancelled' ? cancelLabel(order) : status.status || 'Status update'}<span className="tq-sub">{formatDate(status.time)}, {formatTime(status.time)}</span></li>)}</ol> : <span className="tq-sub">No status history yet.</span>}</div>
    </div>
    {shipmentHistory?.startedAt && (
      <section aria-label="Shipment notifications" className="tq-panel">
        <Typography variant="h6">Shipment notifications</Typography>
        {['email', 'whatsapp'].map(channel => (
          <div key={channel}>
            {channel === 'email' ? 'Email' : 'WhatsApp'} — {String(channels[channel] || 'unconfirmed')}
            {shipmentHistory[channel]?.at && ` · ${formatDate(shipmentHistory[channel].at)} ${formatTime(shipmentHistory[channel].at)}`}
          </div>
        ))}
        <span className="tq-sub">Submitted means the provider accepted the message. Delivery is unconfirmed.</span>
        <Button onClick={orderFind}>Refresh status</Button>
      </section>
    )}
    <div className="tq-table-wrap">
      <table className="tq-table">
        <thead><tr><th>Toy</th><th>Batch</th><th className="tq-num">Price</th><th className="tq-num">Quantity</th></tr></thead>
        <tbody>
          {lines.map((item, index) => {
            const product = productFind(item.productId)
            return <tr key={item._id || `${item.productId}-${index}`}>
              <td className="tq-lead"><div className="tq-name">{product?.thumbnailImage && <img className="tq-thumb" src={product.thumbnailImage} alt="" />}<div><b>{product?.productName || item.productName || 'Product details unavailable'}</b><span className="tq-sub">SKU {product?.sku || item.sku || '—'}</span></div></div></td>
              <td data-label="Batch">{product?.batch || '—'}</td>
              <td data-label="Price" className="tq-num">{item.price ?? '—'}</td>
              <td data-label="Quantity" className="tq-num">{item.productQuantity ?? '—'}</td>
            </tr>
          })}
          {!lines.length && <tr><td colSpan="4">No product lines found.</td></tr>}
        </tbody>
      </table>
    </div>
  </Container>
}
export default OrderView
