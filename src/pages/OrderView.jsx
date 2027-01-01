import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, CircularProgress, Container, Stack, Typography } from '@mui/material';
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Url } from '../url/url';

import { billLabel, inferredInr } from '../utils/orderBill';
import { currentChannels } from '../utils/shipmentMessages';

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

  const [saving, setSaving] = useState(false)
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
  return <>
    <Container sx={{ mb: 3 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}><Typography variant="h4">Order: {orderId}</Typography><Stack direction="row" spacing={1}>{NEXT_STEP[order.currentOrderStatus] && <Button variant="outlined" disabled={saving} onClick={() => advance(NEXT_STEP[order.currentOrderStatus])}>{NEXT_STEP[order.currentOrderStatus].label}</Button>}{['dispatched', 'out for delivery', 'delivered'].includes(order.currentOrderStatus) && <Button variant="contained" disabled={printing} onClick={async () => { setPrinting(true); await openInvoice(orderId); setPrinting(false) }}>{printing ? 'Preparing…' : 'Print invoice'}</Button>}<Button onClick={() => navigate('/dashboard/orders')}>Back to orders</Button></Stack></Stack>
      {shipmentHistory?.startedAt && (
        <section aria-label="Shipment notifications" className="border rounded p-3 mb-3">
          <Typography variant="h6">Shipment notifications</Typography>
          {['email', 'whatsapp'].map(channel => (
            <div key={channel}>
              {channel === 'email' ? 'Email' : 'WhatsApp'} — {String(channels[channel] || 'unconfirmed')}
              {shipmentHistory[channel]?.at && ` · ${formatDate(shipmentHistory[channel].at)} ${formatTime(shipmentHistory[channel].at)}`}
            </div>
          ))}
          <small>Submitted means the provider accepted the message. Delivery is unconfirmed.</small>
          <Button onClick={orderFind}>Refresh status</Button>
        </section>
      )}
      {inferredInr(order) && <Alert severity="info" sx={{ mb: 2 }}>* INR inferred from legacy checkout records. The original order has no currency code.</Alert>}
      {fromList && <Alert severity="info" sx={{ mb: 2 }}>Showing the latest matching record from the orders list. The detail service is unavailable.</Alert>}
      <div className="row">
        <div className="col-4"><h5>Order Details</h5><p><strong>User:</strong> {address.receiver || '—'}</p><p><strong>Total Price:</strong> {billLabel(order)}</p><p><strong>Order Date:</strong> {order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : '—'}</p><p><strong>Payment Type:</strong> {order.paymentType === 'cod' ? 'Cash on delivery' : 'Online'}</p><p><strong>Payment Status:</strong> {order.paymentStatus || '—'}</p>{order.paymentProvider === 'razorpay' && <p>Razorpay {order.razorpayPaymentId || order.razorpayOrderId || 'awaiting payment'}</p>}{order.paymentReviewId && <Alert severity="warning">Payment needs review. Do not dispatch.</Alert>}</div>
        <div className="col-4"><h5>Address Details</h5><p><strong>Receiver:</strong> {address.receiver || '—'}</p><p><strong>Phone:</strong> {[address.primaryNumber,address.secondaryNumber].filter(Boolean).map(number => `${countryCode} ${number}`).join(' / ') || '—'}</p><p><strong>Address:</strong> {address.address || '—'}</p>{address.nearBy && <p><strong>Nearby:</strong> {address.nearBy}</p>}<p><strong>City:</strong> {address.city || '—'}</p><p><strong>State:</strong> {address.state || '—'}</p><p><strong>Pincode:</strong> {address.pincode || '—'}</p></div>
        <div className="col-4"><h5>Order Status</h5>{(Array.isArray(order.orderStatus)?order.orderStatus:[]).map((status,index)=><div key={status._id || `${status.status}-${index}`} className="borderNotLast pb-3 ps-3 position-relative"><span className="dot"/><div className="orderStatus"><p className="mb-0 text-capitalize">{status.status || 'Status update'}</p><small className="fs-12 text-muted">{formatDate(status.time)} ({formatTime(status.time)})</small></div></div>)}{!order.orderStatus?.length && <Typography color="text.secondary">No status history available.</Typography>}</div>
      </div>
    </Container>
    <Container><h5>Product Details</h5><div style={{overflowX:'auto'}}><table className="table table-striped table-bordered"><thead><tr><th>S.No.</th><th>Product</th><th>Product Name</th><th>Price</th><th>Quantity</th></tr></thead><tbody>{(Array.isArray(order.product)?order.product:[]).map((item,index)=>{const product=productFind(item.productId);return <tr key={item._id || `${item.productId}-${index}`}><td>{index+1}</td><td>{product?.thumbnailImage?<img src={product.thumbnailImage} alt={product.productName || 'Product'} width={50}/>: '—'}</td><td><div><div><strong>Product:</strong> {product?.productName || item.productName || 'Product details unavailable'}</div><div><strong>SKU:</strong> {product?.sku || item.sku || '—'}</div><div><strong>Batch:</strong> {product?.batch || '—'}</div></div></td><td>{item.price ?? '—'}</td><td>{item.productQuantity ?? '—'}</td></tr>})}{!order.product?.length && <tr><td colSpan="5">No product lines found.</td></tr>}</tbody></table></div></Container>
  </>
}
export default OrderView
