import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Container, Stack, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import Swal from 'sweetalert2';
import { Url } from '../url/url';
import { productdata } from '../redux/slice/product';

export default function InventoryPage() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.product.data || []);
  const [productId, setProductId] = useState('');
  const [inventory, setInventory] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!productId && products.length) setProductId(String(products[0]._id));
  }, [products, productId]);

  const loadInventory = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${Url}/product/inventory/${id}`);
      setInventory(response.data);
    } catch (err) {
      setInventory(null);
      setError(err?.response?.data?.message || 'Unable to load inventory details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) loadInventory(productId);
  }, [productId]);

  const hasVerifiedBalance = Number.isSafeInteger(inventory?.remainingProduct) && inventory.remainingProduct >= 0;

  const saveStock = async (event) => {
    event.preventDefault();
    if (saving || !productId) return;
    const amount = Number(quantity);
    if (!Number.isSafeInteger(amount) || amount < (hasVerifiedBalance ? 1 : 0) || (hasVerifiedBalance && amount === 0)) {
      setError(hasVerifiedBalance ? 'Enter a positive whole-number quantity.' : 'Enter a non-negative whole-number opening balance.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 5 || reason.trim().length > 300) {
      setError('Enter a reason between 5 and 300 characters.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const endpoint = hasVerifiedBalance ? 'receive' : 'reconcile';
      const payload = hasVerifiedBalance
        ? { quantity: amount, reason: reason.trim() }
        : { availableStock: amount, reason: reason.trim() };
      await axios.post(`${Url}/product/inventory/${productId}/${endpoint}`, payload);
      setQuantity('');
      setReason('');
      await loadInventory(productId);
      dispatch(productdata());
      Swal.fire({
        icon: 'success',
        title: hasVerifiedBalance ? 'Stock received' : 'Opening stock recorded',
        text: 'Inventory balance and audit history have been updated.',
        timer: 1800,
        showConfirmButton: false
      });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update inventory. Please refresh and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Helmet><title>Inventory Management | Toynique Admin</title></Helmet>
      <Container>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h4">Inventory Management</Typography>
        </Stack>

        <div className="card p-3 mb-3">
          <div>
            <span id="inventory-product-label" className="form-label fw-bold">Select product</span>
            <select id="inventory-product" aria-labelledby="inventory-product-label" className="form-select" value={productId} onChange={(event) => setProductId(event.target.value)}>
              <option value="">Choose a product</option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>{product.productName} {product.sku ? `— ${product.sku}` : ''}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading && <p className="text-muted">Loading inventory…</p>}

        {inventory && !loading && (
          <>
            <div className="card p-3 mb-3">
              <h5 className="mb-3">{inventory.productName}</h5>
              <div className="row g-3">
                <div className="col-md-4"><div className="border rounded p-3"><small className="text-muted">Recorded total stock</small><h3 className="mb-0">{inventory.totalProduct ?? '—'}</h3></div></div>
                <div className="col-md-4"><div className="border rounded p-3"><small className="text-muted">Available stock</small><h3 className="mb-0">{hasVerifiedBalance ? inventory.remainingProduct : 'Not reconciled'}</h3></div></div>
                <div className="col-md-4"><div className="border rounded p-3"><small className="text-muted">Units not currently available</small><h3 className="mb-0">{hasVerifiedBalance ? Math.max(0, Number(inventory.totalProduct || 0) - inventory.remainingProduct) : '—'}</h3></div></div>
              </div>
              {!hasVerifiedBalance && <p className="text-warning mt-3 mb-0">Record a verified opening available balance before receiving additional stock or accepting new reservations.</p>}
            </div>

            <form className="card p-3 mb-3" onSubmit={saveStock}>
              <h5>{hasVerifiedBalance ? 'Receive stock' : 'Record opening available balance'}</h5>
              <p className="text-muted small">{hasVerifiedBalance ? 'Adds received units to total and available stock.' : 'Sets the available stock after a physical stock count. This does not change recorded total stock.'}</p>
              <div className="row g-3">
                <div className="col-md-4">
                  <span id="inventory-quantity-label" className="form-label">{hasVerifiedBalance ? 'Quantity received' : 'Verified available units'}</span>
                  <input id="inventory-quantity" aria-labelledby="inventory-quantity-label" type="number" min={hasVerifiedBalance ? 1 : 0} step="1" className="form-control" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
                </div>
                <div className="col-md-8">
                  <span id="inventory-reason-label" className="form-label">Reason / reference</span>
                  <input id="inventory-reason" aria-labelledby="inventory-reason-label" type="text" minLength="5" maxLength="300" className="form-control" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Supplier GRN or physical stock count reference" required />
                </div>
              </div>
              <div className="text-end mt-3">
                <button className="btn btn-primary" type="submit" disabled={saving || !productId}>{saving ? 'Saving…' : 'Save inventory update'}</button>
              </div>
            </form>

            <div className="card p-3">
              <h5>Inventory audit history</h5>
              {inventory.inventoryHistory?.length ? (
                <div className="table-responsive">
                  <table className="table table-striped table-bordered align-middle">
                    <thead><tr><th>Date</th><th>Action</th><th>Quantity</th><th>Available balance</th><th>Reason</th></tr></thead>
                    <tbody>
                      {[...inventory.inventoryHistory].reverse().map((entry, index) => (
                        <tr key={entry._id || index}>
                          <td>{entry.createdAt ? new Date(entry.createdAt).toLocaleString('en-IN') : '—'}</td>
                          <td>{entry.action || '—'}</td>
                          <td>{entry.quantity ?? '—'}</td>
                          <td>{entry.newAvailable ?? '—'}</td>
                          <td>{entry.reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-muted mb-0">No inventory adjustments recorded yet.</p>}
            </div>
          </>
        )}
      </Container>
    </>
  );
}
