import { useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, CardContent, Container, Grid, Stack, Typography } from '@mui/material';
import { Url } from '../url/url';
import { summarize } from '../utils/storeSummary';

export default function DashboardAppPage() {
  const [summary, setSummary] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, timeout: 20000 };
    Promise.allSettled([
      axios.get(`${Url}/api/order/filterOrder`, { ...options, params: { page: 1, limit: 1, currentOrderStatus: 'all' } }),
      axios.get(`${Url}/product`, options),
    ]).then(([orders, catalog]) => {
      if (!controller.signal.aborted) setSummary(summarize(orders, catalog));
    });
    return () => controller.abort();
  }, [refresh]);

  const cards = [
    ['Orders · all statuses', summary?.orders, 'orders'],
    ['Products', summary?.products, 'products'],
    ['Low stock · 0–5 units', summary?.low, 'products'],
    ['Invalid or missing balances', summary?.review, 'products'],
  ];

  return (
    <>
      <Helmet><title>Dashboard | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h4">Store overview</Typography>
          <Button variant="outlined" disabled={!summary} onClick={() => {
            setSummary(null);
            setRefresh((value) => value + 1);
          }}>Refresh</Button>
        </Stack>
        {summary?.orders === null && <Alert severity="error">Order count unavailable. Refresh to retry.</Alert>}
        {summary?.products === null && <Alert severity="error">Inventory counts unavailable. Refresh to retry.</Alert>}
        <Grid container spacing={2} aria-busy={!summary}>
          {cards.map(([label, value, path]) => (
            <Grid item xs={12} sm={6} md={3} key={label}>
              <Card component={Link} to={`/dashboard/${path}`} sx={{ display: 'block', textDecoration: 'none' }}>
                <CardContent>
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography variant="h4">{summary ? value?.toLocaleString('en-IN') ?? '—' : 'Loading…'}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        <Typography variant="body2" color="text.secondary" mt={2}>
          Orders include unpaid and cancelled orders. Low stock excludes products without a valid available balance.
        </Typography>
        {summary?.lowStock.length > 0 && (
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" mb={1}>Low stock</Typography>
              {summary.lowStock.map((item) => (
                <Stack key={item._id} direction="row" justifyContent="space-between" spacing={2} py={1}>
                  <Typography component={Link} to={`/dashboard/product/${item._id}`}>
                    {item.productName || item.sku || 'View product'}
                  </Typography>
                  <Typography color={item.remainingProduct ? 'text.primary' : 'error.main'}>
                    {item.remainingProduct ? `${item.remainingProduct} left` : 'Sold out'}
                  </Typography>
                </Stack>
              ))}
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  );
}
