import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Alert, Button, Container } from '@mui/material';
import { Url } from '../url/url';
import HealthView from '../sections/health/HealthView';

export default function SiteHealth() {
  const [reports, setReports] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(`${Url}/api/health`, { timeout: 20000 });
      if (!Array.isArray(data?.reports)) throw new Error('Unexpected reply');
      setReports(data.reports);
      setProblem('');
    } catch (error) {
      setProblem(error.response?.status === 404 ? 'Bug tracking starts after the next server update.' : 'The bug list could not be loaded.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (item, status) => {
    setBusy(true);
    try {
      await axios.put(`${Url}/api/health/status`, { id: item._id, status }, { timeout: 20000 });
      await load();
    } catch {
      setProblem('That change was not saved. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Helmet><title>Site health | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        {problem && <Alert severity="info" sx={{ mb: 2 }} action={<Button onClick={load}>Try again</Button>}>{problem}</Alert>}
        {reports && <HealthView reports={reports} onStatus={setStatus} busy={busy} />}
        {!reports && !problem && <p>Loading…</p>}
      </Container>
    </>
  );
}
