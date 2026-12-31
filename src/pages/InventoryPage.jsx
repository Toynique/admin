import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import axios from 'axios';
import { Url } from '../url/url';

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
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Box><Typography variant="h4">Inventory</Typography><Typography variant="body2" color="text.secondary">Available stock, opening-balance reconciliation and incoming stock.</Typography></Box>
        <Button variant="contained" onClick={loadProducts} disabled={loading || busy}>Refresh</Button>
      </Stack>
      {notice && <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Grid container spacing={2} mb={3}>
        {[['Products', stats.total], ['Verified balances', stats.verified], ['Needs reconciliation', stats.review], ['Low / zero stock', stats.low]].map(([label, value]) => <Grid item xs={6} md={3} key={label}><Card><CardContent><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h4">{value}</Typography></CardContent></Card></Grid>)}
      </Grid>
      <Card sx={{ mb: 3 }}><CardContent>
        <Typography variant="h6" mb={2}>Product stock</Typography>
        {loading ? <Box textAlign="center" py={4}><CircularProgress /></Box> : <Box sx={{ overflowX: 'auto' }}>
          <Table size="small"><TableHead><TableRow><TableCell>Product</TableCell><TableCell>SKU</TableCell><TableCell align="right">Total</TableCell><TableCell align="right">Available</TableCell><TableCell>Status</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead>
            <TableBody>{products.map((p) => {
              const verified = Number.isSafeInteger(p.remainingProduct);
              return <TableRow key={p._id} hover selected={String(selectedId) === String(p._id)} onClick={() => setSelectedId(p._id)} sx={{ cursor: 'pointer' }}>
                <TableCell sx={{ minWidth: 180 }}>{p.productName}</TableCell><TableCell>{p.sku || '—'}</TableCell><TableCell align="right">{Number.isSafeInteger(p.totalProduct) ? p.totalProduct : '—'}</TableCell><TableCell align="right">{verified ? p.remainingProduct : 'Unverified'}</TableCell>
                <TableCell>{verified ? <Chip size="small" color={p.remainingProduct <= 5 ? 'warning' : 'success'} label={p.remainingProduct <= 5 ? 'Low stock' : 'Verified'} /> : <Chip size="small" color="warning" label="Reconcile" />}</TableCell>
                <TableCell align="right"><Button size="small" disabled={busy || loading || Boolean(error)} onClick={(e) => { e.stopPropagation(); openAdjustment(p); }}>{verified ? 'Receive stock' : 'Set opening balance'}</Button></TableCell>
              </TableRow>;
            })}{!products.length && <TableRow><TableCell colSpan={6} align="center">No products found.</TableCell></TableRow>}</TableBody>
          </Table>
        </Box>}
      </CardContent></Card>
      <Card><CardContent>
        <Typography variant="h6">Inventory history</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>Select a product above to inspect its recorded adjustments.</Typography>
        {!selected ? <Alert severity="info">Select a product to view its history.</Alert> :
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
