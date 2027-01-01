import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
// @mui
import { Container, Stack, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ClipLoader from "react-spinners/ClipLoader"; 

import { Url, orderStatusMessage } from '../url/url';
import updateOrder from '../utils/updateOrder';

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

const statusLabels = { ...orderStatusMessage, processing: 'Ready to Ship', dispatched: 'Shipped' }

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
  const orderStatusColor = (orderStatus) => {
    switch (orderStatus) {
      case 'confirmed':
        return "text-success";
      // break;
      case "cancelled":
        return "text-danger";
      // break;
      // Add more cases as needed
      default:
        return null
    }
  }


  return (
    <>
      <Helmet>
        <title>Orders | Toynique Admin</title>
      </Helmet>

      <Container>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h4" gutterBottom>
            Order
          </Typography>
          {/* <Button variant="contained" startIcon={<Iconify icon="eva:plus-fill" />}>
            <Link className='text-white ' to="/dashboard/add-product">Add New</Link>
          </Button> */}
        </Stack>
      </Container>

      <Container className='mb-2'>
        <div className='border rounded px-2 py-2 d-flex justify-content-between'>
          <div>
            {startDate && endDate ?
              <p className='mb-1 text-muted'> <span className='text-warning'>{formatedDate(startDate)}</span>  to <span className='text-warning'>{formatedDate(endDate)}</span> </p>
              : null}
            <p className="mb-0">Status and date matches across all pages: {totalOrder ?? '—'}</p>
            <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Order ID on this page" aria-label="Filter this page by order ID" className="form-control" />

          </div>
          <div className='d-flex gap-3'>
            <form className='d-flex justify-content-between align-itmes-end gap-3' onSubmit={e => filterWithDate(e)}>
              <div className="form-group">
                <p className='mb-0 text-muted'>Start Date</p>
                <input type="date" name="startDate" value={startDate} className='form-control' onChange={e => { setPage(1); setStartDate(e.target.value) }} required />
              </div>
              <div className="form-group">
                <p className='mb-0 text-muted'>End Date</p>
                <input type="date" name="endDate" value={endDate} className='form-control' onChange={e => { setPage(1); setEndDate(e.target.value) }} required />
              </div>
              <div className='mt-auto'>
                <button className='btn btn-outline-primary h-auto' type='submit' >Filter Order</button>
              </div>
            </form>
            {startDate && endDate ?
              <div className='mt-auto'>
                <button className='btn btn-outline-danger h-auto' onClick={removeDateFunc}  > Reset Date</button>
              </div> : null}
          </div>
        </div>
      </Container>

      <Container className=' '>
        <div className='d-flex align-items-end justify-content-between felx-wrap bg-lightgray rounded-top p-3'>
          <div className='d-flex align-items-cenrter gap-3'>
            <div className="d-flex gap-3 flex-wrap">
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('all')} disabled={currentOrderStatus === "all"}>All</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('pending')} disabled={currentOrderStatus === "pending"}>Pending</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('confirmed')} disabled={currentOrderStatus === "confirmed"}>Confirmed Order</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('processing')} disabled={currentOrderStatus === "processing"}>Ready to Ship</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('dispatched')} disabled={currentOrderStatus === "dispatched"}>Shipped</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('delivered')} disabled={currentOrderStatus === "delivered"}>Delivered</button>
              <button className='btn btn-sm btn-secondary' onClick={() => changeStatus('cancelled')} disabled={currentOrderStatus === "cancelled"}>Cancelled</button>


              {/* <option value="all" >All</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed Order</option>
                <option value="processing">Ready to Ship</option>
                <option value="dispatched">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option> */}
            </div>
            <button className='btn btn-outline-success btn-sm' onClick={fetchOrderData}>Refresh</button>
          </div>
          <div className='d-flex gap-3 align-items-end'>
            <div>
              <p className='mb-1 text-success'>Limit</p>
              <select className='border-0 form-control rounded ' defaultValue={limit} onChange={e => { setPage(1); setLimit(e.target.value) }}>
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            {/* <div className=''>
              <p className='mb-1 text-success'>Order Status </p>
              <select onChange={e => changeStatus(e.target.value)} defaultValue={currentOrderStatus} className='border-0 form-control rounded '>
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed Order</option>
                <option value="processing">Ready to Ship</option>
                <option value="dispatched">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>

            </div> */}
          </div>
        </div>
      </Container>
      <Container>
        {loadError && <p role="alert">{loadError}</p>}
        {!loading && !loadError && visibleOrders.length > 0 && (
          <div className="border rounded p-3 mb-3">
            <strong>Page {page} · {visibleOrders.length} visible orders</strong>
            <div>Successful prepaid orders: {formatAmount(totals.prepaid)}</div>
            <div>COD order value: {formatAmount(totals.cod)}</div>
            {visibleOrders.some(inferredInr) && <div><small>* INR inferred from legacy checkout records. Included in the totals above: {formatAmount(totals.inferred)}.</small></div>}
            <small>Order values include delivery and discounts. They do not measure net collections.
              Excluded rows: {totals.excluded} (pending confirmation, cancelled, failed or unverified).</small>
          </div>
        )}
        <section className='table-responsive'>
          <table className='table table-striped table-bordered text-center table-hover align-top'>
            <thead className='table-primary'>
              <tr className='align-top'>
                <th>S. No.</th>
                <th>Order Id</th>
                <th>User</th>
                <th>Bill</th>
                <th>Total Product</th>
                <th>Order Date/Time</th>
                <th>Payment</th>
                <th>Order Status</th>
                {currentOrderStatus === 'cancelled' &&
                  <th>Reason</th>
                }
                <th>Action</th>
              </tr>
            </thead>
            {!loading ? 
            <tbody>
              {visibleOrders.map((orderValue, i) => {
                return (
                  <tr className='text-center' key={i}>
                    <td>{i + 1}. </td>
                    <td>{orderValue._id} </td>
                    <td>{orderValue.address.receiver} </td>
                    <td>{billLabel(orderValue)}</td>
                    <td>{orderValue.product.length}</td>
                    <td>
                      {formatTime(orderValue.createdAt)} <br />
                      {formatedDate(orderValue.createdAt)}
                    </td>
                    <td>{orderValue.paymentReviewId ? 'Review payment' : orderValue.paymentType === 'cod' ? 'COD' : orderValue.paymentStatus}</td>
                    <td className={`text-capitalize ${orderStatusColor(orderValue.currentOrderStatus)}`}>{statusLabels[orderValue.currentOrderStatus]}</td>
                    {currentOrderStatus === 'cancelled' &&
                      <td>{orderValue?.orderStatus?.find(d => d.status === 'cancelled')?.reason}</td>
                    }
                    <td >
                      <div className='d-flex align-items-center gap-3'>
                        <Link className='btn btn-success btn-sm ' state={{ orderFilters: { startDate, endDate, currentOrderStatus, page, limit } }} to={`/dashboard/order/${orderValue._id}`}>Order Details</Link>

                        {
                          orderValue.currentOrderStatus === 'confirmed' && !orderValue.paymentReviewId && (orderValue.paymentType === 'cod' || orderValue.paymentStatus === 'success') && (
                            <button className='btn btn-outline-success btn-sm' disabled={updating} onClick={() => changeOrder(orderValue, false)}>Accept Order</button>
                          )
                        }
                        {['pending', 'confirmed', 'processing'].includes(orderValue.currentOrderStatus) && !orderValue.paymentReviewId && (
                          <button className='btn btn-outline-danger btn-sm' disabled={updating} onClick={() => rejectOrder(orderValue)}>{orderValue.currentOrderStatus === 'processing' ? 'Cancel order' : 'Reject'}</button>
                        )}
                        {
                          orderValue.currentOrderStatus === 'processing' && !orderValue.paymentReviewId && (orderValue.paymentType === 'cod' || orderValue.paymentStatus === 'success') && (
                            <button className='btn btn-outline-primary btn-sm' disabled={updating} onClick={() => changeOrder(orderValue, true)}>Mark as Shipped</button>
                          )
                        }

                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>: null}


          </table>
          <div className='text-center'>
            {(visibleOrders.length === 0) && !loading && !loadError ?  <p>No Data Found</p> : null   }
            
            <ClipLoader
              color="#3498db"
              loading={loading}
              size={50} // Size of the loader
            />  
          </div>
        </section>

        <div className='d-flex justify-content-center flex-wrap gap-2'>
          {totalOrder > limit ? Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
            <button
              key={pageNum}
              onClick={() => handlePageChange(pageNum)}
              disabled={page === pageNum}
              className='rounded border-1 btn'
            >
              {pageNum}
            </button>
          )) : null}
        </div>
      </Container>

    </>
  );
}

export default Order
