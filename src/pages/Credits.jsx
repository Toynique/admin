import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Container, Typography } from '@mui/material';
import { Url } from '../url/url';
import '../sections/sales/sales.css';

const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;
const LABELS = { refund: 'Refund taken as credits', returned: 'Returned to credits', spent: 'Used on an order', moved_to_original: 'Moved back to original payment' };

export default function Credits() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const load = useCallback(() => {
    setFailed(false);
    axios.get(`${Url}/api/credits/all`, { timeout: 30000 }).then((res) => setData(res.data)).catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  const moveBack = async (entry) => {
    const reason = window.prompt(`Move unspent credits from order ${entry.orderId} back to the customer’s original payment method.\n\nThe credits are removed first. Why are you doing this?`);
    if (!reason?.trim()) return;
    setBusy(entry._id);
    try {
      const res = await axios.post(`${Url}/api/credits/move-back`, { entryId: entry._id, reason });
      window.alert(res.data.started ? `Refund of ${rupees(res.data.amountPaise)} started.` : `Credits removed, but the automatic refund failed. Refund ${rupees(res.data.amountPaise)} by hand.`);
    } catch (error) {
      window.alert(error.response?.data?.message || 'This could not be confirmed. Reload before trying again.');
    }
    setBusy('');
    load();
  };

  const name = (userId) => data.accounts.find((account) => account.userId === userId)?.name || 'Customer';

  return (
    <>
      <Helmet><title>Toynique Credits | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <Typography variant="h4" mb={2}>Toynique Credits</Typography>
        {failed && <Alert severity="error" action={<Button onClick={load}>Try again</Button>}>Credits could not be loaded.</Alert>}
        {!failed && !data && <p>Reading credits…</p>}
        {data && (
          <div className="sd">
            <section className="sd-panel sd-gap">
              <h3>Unused credits you owe: {rupees(data.owedPaise)}</h3>
              {data.accounts.length === 0 && <p className="sd-none">No customer has credits yet.</p>}
              <ul className="sd-list">
                {data.accounts.map((account) => (
                  <li key={account.userId}><div className="sd-row"><span>{account.name}<small> · {account.email}</small></span><b>{rupees(account.balancePaise)}</b></div></li>
                ))}
              </ul>
            </section>
            <section className="sd-panel sd-gap">
              <h3>History</h3>
              {data.entries.length === 0 && <p className="sd-none">Nothing yet.</p>}
              <ul className="sd-list">
                {data.entries.map((entry) => (
                  <li key={entry._id}><div className="sd-row">
                    <span>{name(entry.userId)} · <Link to={`/dashboard/order/${entry.orderId}`}>Order {entry.orderId}</Link>
                      <small> · {LABELS[entry.kind]} · {new Date(entry.createdAt).toLocaleString('en-IN')}{entry.note && ` · ${entry.note}`}</small></span>
                    <span>
                      <b>{entry.paise < 0 ? '−' : '+'}{rupees(Math.abs(entry.paise))}</b>
                      {entry.movable && <Button size="small" disabled={Boolean(busy)} onClick={() => moveBack(entry)}>Move back to original payment</Button>}
                    </span>
                  </div></li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Container>
    </>
  );
}
