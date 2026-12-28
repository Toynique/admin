import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Alert, Button, Container, Pagination, Stack, TextField, Typography } from '@mui/material';
import axios from 'axios';
import { Url } from '../url/url';

const limit = 100;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});

function accountDate(row) {
  if (typeof row.createdAt === 'string' && Number.isFinite(Date.parse(row.createdAt))) {
    return dateFormat.format(new Date(row.createdAt));
  }
  if (!/^[a-f0-9]{24}$/i.test(row._id)) return 'Unavailable';
  const time = Number.parseInt(row._id.slice(0, 8), 16) * 1000;
  if (!time || time > Date.now()) return 'Unavailable';
  return `${dateFormat.format(new Date(time))} (estimated)`;
}

function parsePage(payload, page) {
  const { data, currentPage, totalUser, totalPages } = payload || {};
  if (!Array.isArray(data) || currentPage !== page || !Number.isSafeInteger(totalUser) ||
      totalUser < 0 || totalPages !== Math.ceil(totalUser / limit) || data.length > limit ||
      data.length !== Math.max(0, Math.min(limit, totalUser - (page - 1) * limit))) {
    throw new Error('Invalid customer page');
  }
  const customers = data.map((row) => {
    if (typeof row?._id !== 'string' || !row._id) throw new Error('Invalid customer');
    return {
      id: row._id,
      accountDate: accountDate(row),
      name: typeof row.name === 'string' ? row.name : '',
      email: typeof row.email === 'string' ? row.email : '',
      orders: Number.isSafeInteger(row.totalOrders) && row.totalOrders >= 0 ? row.totalOrders : null,
    };
  });
  return { customers, totalUser, totalPages };
}

function matches(customer, query) {
  const term = query.trim().toLowerCase();
  return customer.name.toLowerCase().includes(term) || customer.email.toLowerCase().includes(term);
}

export default function User() {
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult(null);
    setFailed(false);
    axios.get(`${Url}/user/get`, { params: { page, limit }, signal, timeout: 20000 })
      .then(({ data }) => {
        if (signal.aborted) return;
        const next = parsePage(data, page);
        if (page > Math.max(1, next.totalPages)) {
          setPage(Math.max(1, next.totalPages));
          return;
        }
        setResult(next);
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [page, refresh]);

  const rows = result?.customers.filter((customer) => matches(customer, query)) || [];

  return (
    <>
      <Helmet><title>Customers | Toynique Admin</title></Helmet>
      <Container>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h4">Customers</Typography>
          <Button variant="outlined" disabled={!result && !failed} onClick={() => setRefresh((value) => value + 1)}>
            {failed ? 'Retry' : 'Refresh'}
          </Button>
        </Stack>
        {failed && <Alert severity="error">Unable to load customers. Retry or sign in again.</Alert>}
        {!result && !failed && <Typography role="status">Loading customers…</Typography>}
        {result && (
          <Stack spacing={2}>
            <Typography>Total customers: {result.totalUser.toLocaleString('en-IN')}</Typography>
            <TextField type="search" label="Search this page by name or email" size="small"
              value={query} onChange={(event) => setQuery(event.target.value)} />
            {rows.length === 0 ? (
              <Alert severity="info">{result.totalUser ? 'No matches on this page.' : 'No customers registered.'}</Alert>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle">
                  <caption>Estimated dates come from MongoDB record IDs. The original registration date is unknown for these accounts.</caption>
                  <thead><tr><th>Name</th><th>Email</th><th>Account created (IST)</th><th>Orders (all statuses)</th></tr></thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name || '—'}</td>
                        <td>{row.email || '—'}</td>
                        <td>{row.accountDate}</td>
                        <td>{row.orders ?? 'Unavailable'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {result.totalPages > 1 && (
              <Pagination count={result.totalPages} page={page} siblingCount={0}
                onChange={(_, next) => { setQuery(''); setPage(next); }} />
            )}
          </Stack>
        )}
      </Container>
    </>
  );
}
