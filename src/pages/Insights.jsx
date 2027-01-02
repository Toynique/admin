import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Container, Typography } from '@mui/material';
import { Url } from '../url/url';
import InsightsView from '../sections/insights/InsightsView';

export default function Insights() {
  const [params] = useSearchParams();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    setData(null);
    const options = { timeout: 30000 };
    Promise.allSettled([axios.get(`${Url}/api/order`, options), axios.get(`${Url}/product`, options), axios.get(`${Url}/api/rating/all`, options)])
      .then(([orders, products, reviews]) => {
        if (!Array.isArray(orders.value?.data)) { setFailed(true); return; }
        setData({ orders: orders.value.data, products: Array.isArray(products.value?.data) ? products.value.data : null, reviews: Array.isArray(reviews.value?.data) ? reviews.value.data : null });
      });
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <Helmet><title>Insights | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <Typography variant="h4" mb={2}>Insights</Typography>
        {failed && <Alert severity="error" action={<Button onClick={load}>Try again</Button>}>Insights could not be loaded.</Alert>}
        {!failed && !data && <p>Reading your orders…</p>}
        {data && <InsightsView {...data} question={params.get('q')} Link={Link} />}
      </Container>
    </>
  );
}
