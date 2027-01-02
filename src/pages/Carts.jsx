import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Alert, Button, Container, Typography } from '@mui/material';
import { Url } from '../url/url';
import { alertsSupported, currentSubscription, needsHomeScreen, turnOnAlerts } from '../utils/alerts';
import '../sections/sales/sales.css';

const when = (date) => new Date(date).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const mail = (cart) => `mailto:${encodeURIComponent(cart.email)}?subject=${encodeURIComponent('Your Toynique cart')}&body=${encodeURIComponent(`Hello ${cart.name},\n\nThis is Toynique. You left ${cart.toys.map((toy) => toy.name).join(', ')} in your cart. Can we help?\n`)}`;

function AlertSwitch() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => { if (alertsSupported()) currentSubscription().then((sub) => setOn(Boolean(sub))).catch(() => {}); }, []);

  if (needsHomeScreen()) return <Alert severity="info" sx={{ mb: 2 }}>For alerts on iPhone: tap Share, then “Add to Home Screen”, open Toynique Admin from the new icon and come back to this page.</Alert>;
  if (!alertsSupported()) return <Alert severity="info" sx={{ mb: 2 }}>This browser cannot show alerts. Try Chrome, Edge or Safari.</Alert>;

  const toggle = async () => {
    setBusy(true);
    setNote('');
    try {
      if (on) {
        const sub = await currentSubscription();
        await axios.post(`${Url}/api/reminders/alerts/off`, { endpoint: sub?.endpoint });
        await sub?.unsubscribe();
        setOn(false);
      } else {
        const { data } = await axios.get(`${Url}/api/reminders/alerts/key`);
        const subscription = await turnOnAlerts(data.publicKey);
        const saved = await axios.post(`${Url}/api/reminders/alerts/on`, { subscription: subscription.toJSON() });
        setOn(true);
        setNote(saved.data.tested ? 'A test alert is on its way.' : 'Saved, but the test alert could not be sent.');
      }
    } catch (error) {
      setNote(error.response?.data?.message || error.message || 'That did not work. Please try again.');
    }
    setBusy(false);
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <Button variant={on ? 'outlined' : 'contained'} onClick={toggle} disabled={busy}>{on ? 'Turn off alerts on this device' : 'Turn on alerts on this device'}</Button>
      {note && <Typography variant="body2" mt={1} role="status">{note}</Typography>}
    </div>
  );
}

export default function Carts() {
  const [carts, setCarts] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    axios.get(`${Url}/api/reminders/carts`, { timeout: 30000 })
      .then(({ data }) => setCarts(data.carts))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <Helmet><title>Abandoned carts | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <Typography variant="h4" mb={2}>Abandoned carts</Typography>
        <AlertSwitch />
        {failed && <Alert severity="error" action={<Button onClick={load}>Try again</Button>}>Carts could not be loaded.</Alert>}
        {!failed && !carts && <p>Reading carts…</p>}
        {carts && (
          <div className="sd">
            <section className="sd-panel sd-gap">
              <p className="sd-note">Carts of signed-in customers, newest first. Unfinished payments are under Insights.</p>
              {carts.length === 0 && <p className="sd-none">No carts waiting.</p>}
              <ul className="sd-list">
                {carts.map((cart) => (
                  <li key={cart.userId}><div className="sd-row">
                    <span>{cart.name} · {cart.toys.map((toy) => `${toy.name} × ${toy.quantity}`).join(', ')}
                      <small> · added {when(cart.addedAt)}{cart.remindedAt && ` · reminded ${when(cart.remindedAt)}`}{cart.optedOut && ' · asked for no reminders'}</small></span>
                    {cart.email && !cart.optedOut ? <a className="sd-open" href={mail(cart)}>Email</a> : <small>{cart.phone}</small>}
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
