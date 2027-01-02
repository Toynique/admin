import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, TextField, Typography } from '@mui/material';
import axios from 'axios';
import { Url } from '../url/url';
import PageHead from '../components/page/PageHead';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [mode, setMode] = useState('receive');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [history, setHistory] = useState(null);
  const [adjustmentError, setAdjustmentError] = useState('');
  const [query, setQuery] = useState('');

  const loadProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${Url}/product`);
      if (!Array.isArray(response.data) || response.data.some((product) => !product?._id)) {
        setError('The product list is incomplete. Refresh before adjusting stock.');
        return;
      }
      setProducts(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load inventory. Please sign in again or retry.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadProducts(); }, []);

  const selected = products.find((p) => String(p._id) === String(selectedId));
  useEffect(() => {
    setHistory(null);
    let active = true;
    if (selectedId) {
      axios.get(`${Url}/product/inventory/${selectedId}`)
        .then((response) => { if (active) setHistory({ id: selectedId, entries: response.data?.inventoryHistory }); })
        .catch(() => { if (active) setHistory({ id: selectedId, entries: null }); });
    }
    return () => { active = false; };
  }, [selectedId, products]);
  const stats = useMemo(() => ({
    total: products.length,
    verified: products.filter((p) => Number.isSafeInteger(p.remainingProduct)).length,
    review: products.filter((p) => !Number.isSafeInteger(p.remainingProduct)).length,
    low: products.filter((p) => Number.isSafeInteger(p.remainingProduct) && p.remainingProduct <= 5).length
  }), [products]);

  const openAdjustment = (product) => {
    setSelectedId(product._id);
    setMode(Number.isSafeInteger(product.remainingProduct) ? 'receive' : 'reconcile');
    setQuantity('');
    setReason('');
    setNotice('');
    setAdjustmentError('');
    setDialogOpen(true);
  };

  const saveAdjustment = async () => {
    if (busy || loading || error || !selected) return;
    const amount = Number(quantity);
    if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(amount) || (mode === 'receive' && amount === 0)) {
      setAdjustmentError(mode === 'receive' ? 'Enter a whole number greater than zero.' : 'Enter a whole number, including 0 if stock is empty.');
      return;
    }
    if (reason.trim().length < 5) {
      setAdjustmentError('Please enter a reason of at least 5 characters.');
      return;
    }
    setBusy(true);
    setAdjustmentError('');
    try {
      const endpoint = mode === 'reconcile'
        ? `${Url}/product/inventory/${selected._id}/reconcile`
        : `${Url}/product/inventory/${selected._id}/receive`;
      const payload = mode === 'reconcile'
        ? { availableStock: amount, reason: reason.trim() }
        : { quantity: amount, reason: reason.trim() };
      await axios.post(endpoint, payload);
      setDialogOpen(false);
      setNotice(mode === 'reconcile' ? 'Opening balance recorded.' : 'Stock receipt recorded.');
      setQuantity('');
      setReason('');
      await loadProducts();
    } catch (err) {
      const status = err.response?.status;
      if (status === 400 || status === 422) {
        setAdjustmentError(err.response?.data?.message || 'Check the quantity and reason before saving.');
        return;
      }
      setDialogOpen(false);
      setError('Stock update could not be confirmed. Refresh and check the inventory history before entering another adjustment.');
    } finally {
      setBusy(false);
    }
  };

  return <>
    <Helmet><title>Inventory | Toynique Admin</title></Helmet>
    <Container maxWidth="xl">
      <PageHead title="Stock" note="What is available, what is running low and what has come in.">
        <Button variant="outlined" onClick={loadProducts} disabled={loading || busy}>Refresh</Button>
      </PageHead>
      {notice && <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Grid container spacing={2} mb={3}>
        {[['Products', stats.total], ['Verified balances', stats.verified], ['Needs reconciliation', stats.review], ['Low / zero stock', stats.low]].map(([label, value]) => <Grid item xs={6} md={3} key={label}><Card><CardContent><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h4">{value}</Typography></CardContent></Card></Grid>)}
      </Grid>
      <div className="tq-panel">
        <input type="search" className="tq-input" style={{ width: '100%' }} aria-label="Find a toy by name or SKU" placeholder="Find a toy by name or SKU" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {loading ? <Box textAlign="center" py={4}><CircularProgress /></Box> : <div className="tq-table-wrap">
        <table className="tq-table">
          <thead><tr><th>Toy</th><th className="tq-num">Total</th><th className="tq-num">Available</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{products.filter((p) => `${p.productName} ${p.sku || ''}`.toLowerCase().includes(query.trim().toLowerCase())).map((p) => {
            const verified = Number.isSafeInteger(p.remainingProduct);
            const [tone, label] = !verified ? ['warn', 'Reconcile'] : p.remainingProduct <= 0 ? ['bad', 'Sold out'] : p.remainingProduct <= 5 ? ['warn', 'Low stock'] : ['good', 'In stock'];
            return <tr key={p._id} className={String(selectedId) === String(p._id) ? 'on' : ''}>
              <td className="tq-lead"><div className="tq-name"><img className="tq-thumb" src={p.thumbnailImage} alt="" /><div><b>{p.productName}</b><span className="tq-sub">{p.sku || 'No SKU'}</span></div></div></td>
              <td data-label="Total" className="tq-num">{Number.isSafeInteger(p.totalProduct) ? p.totalProduct : '—'}</td>
              <td data-label="Available" className="tq-num">{verified ? <b>{p.remainingProduct}</b> : 'Unverified'}</td>
              <td data-label="Status"><span className={`tq-pill ${tone}`}>{label}</span></td>
              <td data-label="Action"><div className="tq-actions">
                <button type="button" className="tq-btn" onClick={() => { setSelectedId(p._id); document.getElementById('tq-history')?.scrollIntoView({ behavior: 'smooth' }); }}>History</button>
                <button type="button" className="tq-btn main" disabled={busy || loading || Boolean(error)} onClick={() => openAdjustment(p)}>{verified ? 'Receive stock' : 'Set opening balance'}</button>
              </div></td>
            </tr>;
          })}</tbody>
        </table>
        {!products.length && <div className="tq-empty">No toys found.</div>}
      </div>}
      <Card id="tq-history"><CardContent>
        <Typography variant="h6">Inventory history</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>Press History on a toy to see its recorded changes.</Typography>
        {!selected ? <Alert severity="info">No toy selected.</Alert> :
          history?.id !== selectedId ? <Alert severity="info">Loading inventory history…</Alert> :
          !Array.isArray(history.entries) ? <Alert severity="error">Inventory history unavailable. Refresh to retry.</Alert> :
          !history.entries.length ? <Alert severity="info">No adjustments recorded for this product.</Alert> : history.entries.slice().reverse().map((entry) => <Box key={entry._id || entry.createdAt} py={1.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}><Box><Typography fontWeight={600}>{({ opening_balance: 'Opening balance', stock_received: 'Stock received', stock_reserved: 'Stock reserved', stock_released: 'Reserved stock released', stock_committed: 'Reserved stock committed' })[entry.action] || 'Inventory event'} · {entry.quantity} units</Typography><Typography variant="body2" color="text.secondary">{entry.reason}</Typography><Typography variant="caption" color="text.secondary">{entry.adminId && entry.adminId !== 'system' ? `Admin: ${entry.adminId}` : 'Automated order event'}{entry.orderId ? ` · Order: ${entry.orderId}` : ''} · {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : 'Date unavailable'}</Typography></Box><Typography variant="body2">Available: {entry.previousAvailable ?? 'Unverified'} → {entry.newAvailable}</Typography></Stack><Divider sx={{ mt: 1.5 }} />
        </Box>)}
      </CardContent></Card>
    </Container>
    <Dialog open={dialogOpen} onClose={() => !busy && setDialogOpen(false)} fullWidth maxWidth="sm">
      <DialogTitle>{mode === 'reconcile' ? 'Record verified opening balance' : 'Receive new stock'}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={2}>{selected?.productName}</Typography>
        {mode === 'reconcile' ? <Alert severity="warning" sx={{ mb: 2 }}>Enter the physically verified available quantity. Total stock will not change.</Alert> : <Alert severity="info" sx={{ mb: 2 }}>Received units are added to total and available stock.</Alert>}
        {adjustmentError && <Alert severity="error">{adjustmentError}</Alert>}
        <TextField fullWidth disabled={busy} required type="number" label={mode === 'reconcile' ? 'Verified available quantity' : 'Quantity received'} value={quantity} onChange={(e) => setQuantity(e.target.value)} inputProps={{ min: mode === 'receive' ? 1 : 0, step: 1 }} sx={{ my: 1 }} />
        <TextField fullWidth disabled={busy} multiline minRows={3} label="Reason / reference" value={reason} onChange={(e) => setReason(e.target.value)} inputProps={{ maxLength: 300 }} helperText="At least 5 characters; saved in the audit history." />
      </DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setDialogOpen(false)}>Cancel</Button><Button disabled={busy || !selected} variant="contained" onClick={saveAdjustment}>{busy ? 'Saving…' : 'Save adjustment'}</Button></DialogActions>
    </Dialog>
  </>;
}
