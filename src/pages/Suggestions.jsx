import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Container, Typography } from '@mui/material';
import SuggestionList from '../sections/health/SuggestionList';
import loadSuggestions from '../sections/health/loadSuggestions';

export default function Suggestions() {
  const [result, setResult] = useState(null);
  const load = useCallback(() => { setResult(null); loadSuggestions().then(setResult); }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <Helmet><title>Suggestions | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <Typography variant="h4" mb={2}>Suggested improvements</Typography>
        {result?.missing.length > 0 && <Alert severity="info" sx={{ mb: 2 }} action={<Button onClick={load}>Try again</Button>}>Not checked this time: {result.missing.join(', ')}.</Alert>}
        {!result && <p>Checking your shop…</p>}
        {result && <div className="sd"><SuggestionList items={result.items} Link={Link} /></div>}
      </Container>
    </>
  );
}
