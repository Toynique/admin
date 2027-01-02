import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
// @mui
import { Container } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ClipLoader from "react-spinners/ClipLoader"; 

import { Url, orderStatusMessage } from '../url/url';
import updateOrder from '../utils/updateOrder';
import { openInvoice } from '../utils/invoice';
import { lockedUntil, unlockLabel } from '../utils/fulfilment';
import { isReturned } from '../utils/returns';
import { cancelLabel } from '../utils/cancelLabel';

import { choiceOverdue, markRefundSent, recordChoice, sendRefund } from '../utils/refunds';
import PageHead from '../components/page/PageHead';
import { billLabel, formatAmount, inferredInr, orderPaise } from '../utils/orderBill';

function pageTotals(rows) {
  const totals = { prepaid: 0, cod: 0, excluded: 0, inferred: 0 }
  rows.forEach((order) => {
    const amount = orderPaise(order)
    const active = !order.paymentReviewId && ['confirmed', 'processing', 'dispatched', 'out for delivery', 'delivered'].includes(order.currentOrderStatus)
    if (active && amount !== null && order.paymentType === 'prepaid' && order.paymentStatus === 'success') {
      totals.prepaid += amount
    } else if (active && amount !== null && order.paymentType === 'cod' && ['pending', 'success'].includes(order.paymentStatus)) {
      totals.cod += amount
    } else {
      totals.excluded += 1
      return
    }
    if (inferredInr(order)) totals.inferred += amount
  })
  return totals
}

const statusLabels = { ...orderStatusMessage, processing: 'Ready to Ship', dispatched: 'Shipped', 'out for delivery': 'Out for delivery' }

const Order = () => {
  const [search, setSearch] = useState('')
  const [loadError, setLoadError] = useState('')
  const changeStatus = (status) => {
    setPage(1)
    setCurrentOrderStatus(status)
  }
  const [currentOrderStatus, setCurrentOrderStatus] = useState('confirmed')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [totalOrder, setTotalOrder] = useState(null)
  const [totalPages, setTotalPages] = useState(0)
  const [orderAllData, setOrderAllData] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)


  const requestSequence = useRef(0)

  useEffect(() => {
    // A half-entered date range is not a valid filter. Wait until both dates
    // are selected; clearing both dates returns to the unfiltered list.
    setOrderAllData([])
    setTotalOrder(null)
    setTotalPages(0)
    setSearch('')
    setLoadError('')
    if (Boolean(startDate) !== Boolean(endDate) || startDate > endDate) {
      setLoadError('Select both dates in chronological order or clear both dates.')
      setLoading(false)
      return undefined
    }

    requestSequence.current += 1
    const requestId = requestSequence.current
    const controller = new AbortController()

    const loadOrders = async () => {
      setLoading(true)
      try {
        const response = await axios.get(`${Url}/api/order/filterOrder`, {
          params: { startDate, endDate, currentOrderStatus, page, limit },
          signal: controller.signal, timeout: 20000
        })
        if (controller.signal.aborted || requestId !== requestSequence.current) return
        if (response.status === 200 && Array.isArray(response.data?.data) &&
          response.data.data.every((row) => row?._id && row.address && Array.isArray(row.product)) &&
          Number.isSafeInteger(response.data.totalOrder) && Number.isSafeInteger(response.data.totalPages)) {
          setOrderAllData(response.data.data)
          setTotalOrder(response.data.totalOrder)
          setTotalPages(response.data.totalPages)
        } else {
          setLoadError('Invalid order response. Refresh to retry.')
        }
      } catch (error) {
        if (!controller.signal.aborted && error.code !== 'ERR_CANCELED' && requestId === requestSequence.current) {
          setLoadError('Unable to load orders. Refresh to retry.')
        }
      } finally {
        if (!controller.signal.aborted && requestId === requestSequence.current) setLoading(false)
      }
    }

    loadOrders()
    return () => {
      controller.abort()
    }
  }, [currentOrderStatus, page, limit, startDate, endDate, refreshKey])

  const visibleOrders = orderAllData.filter((row) => String(row._id).includes(search.trim()))
  const totals = pageTotals(visibleOrders)

  const formatedDate = (date) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('en-IN', options);
  }
  const fetchOrderData = () => {
    // Filter changes are loaded by the single effect above; this increments
    // a refresh key for explicit refreshes and post-action reloads.
    setRefreshKey(currentKey => currentKey + 1)
  }
  const actionLock = useRef(false)
  const [updating, setUpdating] = useState(false)
  const changeOrder = async (order, dispatch) => {
    if (actionLock.current) return
    actionLock.current = true
    setUpdating(true)
    try {
      await updateOrder(order, dispatch,
        (endpoint, body) => axios.put(`${Url}/api/order/${endpoint}`, body, { timeout: 30000 }),
        options => Swal.fire(options), fetchOrderData, {
          read: async (id, signal) => {
            const result = await axios.get(`${Url}/api/order/admin/${id}`, { signal, timeout: 5000 })
            return result.data
          },
          display: text => Swal.update({ text }),
        })
    } finally {
      actionLock.current = false
      setUpdating(false)
    }
  }
  // Turns down an order that has not shipped. The server restocks the toys, emails the customer and refunds online payments.
  const rejectOrder = async (order) => {
    if (actionLock.current) return
    actionLock.current = true
    setUpdating(true)
    try {
      const paid = order.paymentType === 'prepaid' && order.paymentStatus === 'success'
      const { isConfirmed, value } = await Swal.fire({
        icon: 'warning', titleText: `Cancel order #${order._id}?`,
        text: paid
          ? 'The money paid online will be refunded to the customer, and the customer will be emailed. This cannot be undone.'
          : 'The order will be cancelled and the customer will be emailed. This cannot be undone.',
        input: 'text', inputLabel: 'Reason (the customer can see this)', inputValue: 'Cancelled by the shop', inputAttributes: { maxlength: '200' },
        showCancelButton: true, confirmButtonText: 'Yes, cancel it', confirmButtonColor: '#d33', cancelButtonText: 'Keep order', focusCancel: true,
      })
      if (!isConfirmed) return
      try {
        const { data } = await axios.put(`${Url}/api/order/reject`, { orderId: order._id, reason: value }, { timeout: 30000 })
        await Swal.fire({ icon: data.refund === 'manual' ? 'warning' : 'success', titleText: `Order #${order._id} cancelled`,
          text: data.refund === 'manual' ? 'The automatic refund did not go through. Check care@ for what to refund.' : data.refund === 'started' ? 'The refund has been started.' : '' })
        // The order stays in view, marked as rejected, until the list is next loaded.
        const entry = { status: 'cancelled', by: 'store', reason: value, time: new Date().toISOString() }
        setOrderAllData(rows => rows.map(row => (row._id === order._id ? { ...row, currentOrderStatus: 'cancelled', orderStatus: [...(row.orderStatus || []), entry] } : row)))
        return
      } catch (error) {
        await Swal.fire({ icon: 'error', titleText: `Order #${order._id} was not confirmed as cancelled`, text: error.response?.data?.message || 'Refresh and check its status before trying again.' })
      }
      fetchOrderData()
    } finally {
      actionLock.current = false
      setUpdating(false)
    }
  }
  const filterWithDate = (e) => {
    e.preventDefault()
    setPage(1)
  }
  const removeDateFunc = async () => {
    setStartDate('')
    setEndDate('')
    setPage(1)
  }
  const handlePageChange = (newPage) => {
    setPage(newPage);
  };
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const amPm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    hours = String(hours).padStart(2, '0');
    return `${hours}:${minutes} ${amPm}`;
  }
  const payment = (row) => {
    if (row.paymentReviewId) return ['warn', 'Review payment']
    if (row.paymentType === 'cod') return ['info', 'Cash on delivery']
    return row.paymentStatus === 'success' ? ['good', 'Paid online'] : ['warn', `Online: ${row.paymentStatus}`]
  }
  const refundTag = (row) => {
    const status = row.refund?.status
    if (!status) return null
    const [tone, text] = ['awaiting_admin', 'manual'].includes(status) || choiceOverdue(row) ? ['bad', 'Refund due']
      : status === 'awaiting_choice' ? ['warn', 'Customer to choose']
        : status === 'credited' ? ['good', 'Refunded as credits']
          : status === 'failed' ? ['bad', 'Refund failed']
            : ['processed', 'paid'].includes(status) ? ['good', 'Refunded'] : ['info', 'Refund on its way']
    return <span className={`tq-pill ${tone}`}>{text}</span>
  }
  const statusTone = { confirmed: 'warn', processing: 'info', dispatched: 'info', 'out for delivery': 'info', delivered: 'good', cancelled: 'bad' }
  const tabs = [['confirmed', 'To accept'], ['processing', 'Ready to ship'], ['dispatched', 'Shipped'], ['out for delivery', 'Out for delivery'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['pending', 'Pending'], ['refund_due', 'Refunds due'], ['all', 'All']]
  const paid = (row) => !row.paymentReviewId && (row.paymentType === 'cod' || row.paymentStatus === 'success')
  const refund = async (action) => {
    if (actionLock.current) return
    actionLock.current = true
    setUpdating(true)
    const changed = await action()
    actionLock.current = false
    setUpdating(false)
    if (changed) fetchOrderData()
  }

  return (
    <>
      <Helmet>
        <title>Orders | Toynique Admin</title>
      </Helmet>

      <Container maxWidth="xl">
        <PageHead title="Orders" note={`${totalOrder ?? '—'} orders match this status and date, across all pages.`}>
          <button type="button" className="tq-btn" onClick={fetchOrderData}>Refresh</button>
        </PageHead>

        <div className="tq-tabs" role="group" aria-label="Order status">
          {tabs.map(([value, label]) => (
            <button type="button" key={value} aria-pressed={currentOrderStatus === value} onClick={() => currentOrderStatus !== value && changeStatus(value)}>{label}</button>
          ))}
        </div>

        <div className="tq-panel">
          <form className="tq-tools" onSubmit={e => filterWithDate(e)}>
            <label htmlFor="tq-order" className="tq-grow">Order number on this page<input id="tq-order" type="search" className="tq-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="e.g. 100139" /></label>
            <label htmlFor="tq-from">From<input id="tq-from" type="date" className="tq-input" value={startDate} onChange={e => { setPage(1); setStartDate(e.target.value) }} /></label>
            <label htmlFor="tq-to">To<input id="tq-to" type="date" className="tq-input" value={endDate} onChange={e => { setPage(1); setEndDate(e.target.value) }} /></label>
            <label htmlFor="tq-rows">Rows
              <select id="tq-rows" className="tq-input" defaultValue={limit} onChange={e => { setPage(1); setLimit(e.target.value) }}>
                {[10, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            {(startDate || endDate) && <button type="button" className="tq-btn" onClick={removeDateFunc}>Clear dates</button>}
          </form>
        </div>

        {loadError && <p role="alert">{loadError}</p>}
        {!loading && !loadError && visibleOrders.length > 0 && (
          <div className="tq-panel">
            <div className="tq-tools">
              <div className="tq-grow"><span className="tq-sub">Shown on page {page}</span><b>{visibleOrders.length} orders</b></div>
              <div className="tq-grow"><span className="tq-sub">Paid online</span><b>{formatAmount(totals.prepaid)}</b></div>
              <div className="tq-grow"><span className="tq-sub">Cash on delivery value</span><b>{formatAmount(totals.cod)}</b></div>
            </div>
            <span className="tq-sub">Values include delivery and discounts, and are not money collected. Rows left out: {totals.excluded} (pending, cancelled, failed or unverified).
              {visibleOrders.some(inferredInr) && ` * INR inferred from older checkout records: ${formatAmount(totals.inferred)}.`}</span>
          </div>
        )}

        <div className="tq-table-wrap">
          {!loading && visibleOrders.length > 0 && (
            <table className="tq-table">
              <thead><tr><th>Order</th><th>Customer</th><th className="tq-num">Bill</th><th>Items</th><th>Payment</th><th>Status</th>{currentOrderStatus === 'cancelled' && <th>Reason</th>}<th>Actions</th></tr></thead>
              <tbody>
                {visibleOrders.map((orderValue) => {
                  const [tone, text] = payment(orderValue)
                  const opens = orderValue.currentOrderStatus === 'processing' ? lockedUntil(orderValue) : null
                  return (
                    <tr key={orderValue._id}>
                      <td data-label="Order"><div><b>#{orderValue._id}</b><span className="tq-sub">{formatedDate(orderValue.createdAt)}, {formatTime(orderValue.createdAt)}</span></div></td>
                      <td data-label="Customer">{orderValue.address.receiver}</td>
                      <td data-label="Bill" className="tq-num">{billLabel(orderValue)}</td>
                      <td data-label="Items">{orderValue.product.length}</td>
                      <td data-label="Payment"><span className={`tq-pill ${tone}`}>{text}</span>{refundTag(orderValue)}</td>
                      <td data-label="Status"><span className={`tq-pill ${statusTone[orderValue.currentOrderStatus] || ''}`} style={orderValue.currentOrderStatus === 'cancelled' ? { textTransform: 'none' } : undefined}>{orderValue.currentOrderStatus === 'cancelled' ? cancelLabel(orderValue) : (isReturned(orderValue) && 'Returned') || statusLabels[orderValue.currentOrderStatus] || orderValue.currentOrderStatus}</span></td>
                      {currentOrderStatus === 'cancelled' && <td data-label="Reason">{orderValue?.orderStatus?.find(d => d.status === 'cancelled')?.reason}</td>}
                      <td data-label="Actions">
                        <div className="tq-actions">
                          {orderValue.refund?.status === 'awaiting_admin' && <>
                            <button type="button" className="tq-btn main" disabled={updating} onClick={() => refund(() => sendRefund(orderValue, 'original'))}>Refund to original payment</button>
                            <button type="button" className="tq-btn" disabled={updating} onClick={() => refund(() => sendRefund(orderValue, 'credits'))}>Refund as credits</button>
                          </>}
                          {choiceOverdue(orderValue) && <>
                            <button type="button" className="tq-btn main" disabled={updating} onClick={() => refund(() => recordChoice(orderValue, 'bank'))}>Customer chose UPI</button>
                            <button type="button" className="tq-btn" disabled={updating} onClick={() => refund(() => recordChoice(orderValue, 'credits'))}>Customer chose credits</button>
                          </>}
                          {orderValue.refund?.status === 'manual' && <button type="button" className="tq-btn main" disabled={updating} onClick={() => refund(() => markRefundSent(orderValue))}>Mark refund as sent</button>}
                          <Link className="tq-btn" state={{ orderFilters: { startDate, endDate, currentOrderStatus, page, limit } }} to={`/dashboard/order/${orderValue._id}`}>Details</Link>
                          {orderValue.currentOrderStatus === 'confirmed' && paid(orderValue) && <button type="button" className="tq-btn main" disabled={updating} onClick={() => changeOrder(orderValue, false)}>Accept</button>}
                          {orderValue.currentOrderStatus === 'processing' && paid(orderValue) && <>
                            <button type="button" className="tq-btn" disabled={updating || Boolean(opens)} onClick={() => openInvoice(orderValue._id)}>Print invoice</button>
                            <button type="button" className="tq-btn main" disabled={updating || Boolean(opens)} onClick={() => changeOrder(orderValue, true)}>Mark as shipped</button>
                            {opens && <span className="tq-sub">{unlockLabel(opens)}</span>}
                          </>}
                          {['pending', 'confirmed', 'processing'].includes(orderValue.currentOrderStatus) && !orderValue.paymentReviewId && (
                            <button type="button" className="tq-btn danger" disabled={updating} onClick={() => rejectOrder(orderValue)}>{orderValue.currentOrderStatus === 'processing' ? 'Cancel order' : 'Reject'}</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          {visibleOrders.length === 0 && !loading && !loadError && <div className="tq-empty">No orders here.</div>}
          {loading && <div className="tq-empty"><ClipLoader color="#6B3018" loading size={40} /></div>}
        </div>

        <div className="tq-tools" style={{ justifyContent: 'center' }}>
          {totalOrder > limit ? Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
            <button type="button" key={pageNum} className="tq-btn" onClick={() => handlePageChange(pageNum)} disabled={page === pageNum}>{pageNum}</button>
          )) : null}
        </div>
      </Container>
    </>
  );
}

export default Order
