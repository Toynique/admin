import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material';
import axios from 'axios';
import { Url } from '../url/url';
import { returnLabels } from '../utils/returns';

const rupees = paise => `₹${(paise / 100).toLocaleString('en-IN')}`;

// Records a parcel that came back. The server works out the money; nothing changes until Confirm.
const ReturnParcel = ({ order, onDone }) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ reason: '', resolution: 'refund', shippingRupees: '', advanceRupees: '', advanceReference: '', trackingNumber: '', resellable: false });
  const [sums, setSums] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const delivered = order.currentOrderStatus === 'delivered';
  const deliveredAt = (order.orderStatus || []).find(entry => entry.status === 'delivered')?.time;
  const fault = form.reason && form.reason !== 'refused';
  const codInTransit = order.paymentType === 'cod' && !delivered;
  const chargeShipping = form.reason === 'refused' && (order.paymentType === 'prepaid' || Number(form.advanceRupees) > 0);

  const change = name => event => {
    const value = name === 'resellable' ? event.target.checked : event.target.value;
    setForm(previous => ({ ...previous, [name]: value }));
    setSums(null);
    setMessage('');
  };
  const send = async preview => {
    setBusy(true);
    setMessage('');
    try {
      const { data } = await axios.put(`${Url}/api/order/return`, { ...form, orderId: order._id, preview }, { timeout: 30000 });
      if (preview) {
        setSums(data);
      } else {
        setOpen(false);
        if (data.method === 'gateway') window.alert('Return recorded. No money has been sent yet. Send the refund from this order page.');
        else if (data.method === 'hand') window.alert(`Return recorded. Send ${rupees(data.cashPaise ?? data.refundPaise)} by UPI or bank transfer, then press Mark refund as sent.`);
        else if (data.method === 'bank') window.alert('Return recorded. The customer now chooses Toynique Credits or a bank transfer in My orders.');
        await onDone();
      }
    } catch (error) {
      setSums(null);
      setMessage(error.response?.data?.message || 'This could not be confirmed. Reload the order before trying again.');
    } finally {
      setBusy(false);
    }
  };

  return <>
    <Button variant="outlined" color="warning" onClick={() => setOpen(true)}>Returned to us</Button>
    <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="xs">
      <DialogTitle>Order #{order._id}: parcel returned</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField select label="Why it came back" value={form.reason} onChange={change('reason')}>
            {Object.entries(returnLabels).filter(([key]) => !(delivered && key === 'refused')).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
          </TextField>
          {delivered && <Alert severity="warning">Courier damage or a wrong item: accept only if reported within 48 hours of delivery. Manufacturing defect: 6-month warranty{deliveredAt ? ` (delivered ${new Date(deliveredAt).toLocaleString('en-IN')})` : ''}. No return for a change of mind.</Alert>}
          {fault && <TextField select label="What you will do" value={form.resolution} onChange={change('resolution')}>
            <MenuItem value="refund">Refund</MenuItem>
            <MenuItem value="replacement">Send a replacement</MenuItem>
          </TextField>}
          {codInTransit && <TextField label="Already paid to us before delivery (₹)" type="number" inputProps={{ min: 0 }} value={form.advanceRupees} onChange={change('advanceRupees')} helperText="Leave empty if nothing was paid. Check your bank or UPI statement first." />}
          {codInTransit && Number(form.advanceRupees) > 0 && <TextField label="UPI or bank reference of that payment" value={form.advanceReference} onChange={change('advanceReference')} />}
          {chargeShipping && <TextField label="Shipping cost, both ways (₹)" type="number" inputProps={{ min: 1 }} value={form.shippingRupees} onChange={change('shippingRupees')} />}
          {form.reason && <TextField label="Courier tracking number" value={form.trackingNumber} onChange={change('trackingNumber')} inputProps={{ maxLength: 60 }} helperText={chargeShipping ? 'Needed, so the shipping deduction can be checked against the courier bill.' : 'Optional.'} />}
          <FormControlLabel control={<Checkbox checked={form.resellable} onChange={change('resellable')} />} label="The toy can be sold again: add it back to stock" />
          {message && <Alert severity="error">{message}</Alert>}
          {sums && <Alert severity="info">
            Paid {rupees(sums.paidPaise)}{sums.deductionPaise ? `, less ${rupees(sums.deductionPaise)} shipping` : ''}. Refund {rupees(sums.refundPaise)}
            {sums.method === 'gateway' && ', which you then send from the order page as original payment or credits'}
            {sums.method === 'hand' && ', which you send yourself and then mark as sent'}
            {sums.method === 'bank' && ', by bank transfer or Toynique Credits as they choose'}.
          </Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={() => setOpen(false)}>Close</Button>
        {sums
          ? <Button variant="contained" color="warning" disabled={busy} onClick={() => send(false)}>Confirm return</Button>
          : <Button variant="contained" disabled={busy || !form.reason} onClick={() => send(true)}>Show refund</Button>}
      </DialogActions>
    </Dialog>
  </>;
};

ReturnParcel.propTypes = {
  order: PropTypes.shape({ _id: PropTypes.number, currentOrderStatus: PropTypes.string, paymentType: PropTypes.string,
    orderStatus: PropTypes.arrayOf(PropTypes.shape({ status: PropTypes.string, time: PropTypes.string })) }).isRequired,
  onDone: PropTypes.func.isRequired,
};

export default ReturnParcel;
