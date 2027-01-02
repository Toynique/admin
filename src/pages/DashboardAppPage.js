import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Container } from '@mui/material';
import { Url } from '../url/url';
import DashboardView from '../sections/sales/DashboardView';
import loadSuggestions from '../sections/health/loadSuggestions';

export default function DashboardAppPage() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback((signal) => {
    setFailed(false);
    const options = { signal, timeout: 30000 };
    Promise.allSettled([axios.get(`${Url}/api/order`, options), axios.get(`${Url}/product`, options), axios.get(`${Url}/api/health/count`, options)])
      .then(([orders, products, bugs]) => {
        if (signal?.aborted) return;
        if (!Array.isArray(orders.value?.data)) { setFailed(true); return; }
        setData({
          orders: orders.value.data,
          products: Array.isArray(products.value?.data) ? products.value.data : null,
          openBugs: Number.isSafeInteger(bugs.value?.data?.open) ? bugs.value.data.open : null,
        });
      });
  }, []);
  const [visitors, setVisitors] = useState(null);
  const [ideas, setIdeas] = useState(null);
  useEffect(() => { loadSuggestions().then((result) => setIdeas(result.items)); }, []);
  useEffect(() => {
    let active = true;
    const read = () => {
      if (document.visibilityState !== 'visible') return;
      axios.get(`${Url}/api/visits`, { timeout: 15000 })
        .then(({ data: numbers }) => { if (active && Array.isArray(numbers?.days) && numbers.days.length) setVisitors(numbers); })
        .catch(() => {});
    };
    read();
    const timer = window.setInterval(read, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <>
      <Helmet><title>Dashboard | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        {failed && <Alert severity="error" action={<Button onClick={() => load()}>Try again</Button>}>The dashboard could not be loaded.</Alert>}
        {!failed && !data && <p>Loading the dashboard…</p>}
        {data && <DashboardView {...data} visitors={visitors} ideas={ideas} Link={Link} onRefresh={() => { setData(null); load(); }} />}
      </Container>
    </>
  );
}
