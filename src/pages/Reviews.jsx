import { Helmet } from 'react-helmet-async';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import Swal from 'sweetalert2';
import { Button, Card, Chip, Container, Rating, Stack, Tab, Tabs, Typography } from '@mui/material';
import { Url } from '../url/url';

const TABS = [['pending', 'Waiting'], ['published', 'Published'], ['hidden', 'Not shown'], ['all', 'All']];
const statusOf = (review) => (['published', 'hidden'].includes(review.status) ? review.status : 'pending');

export default function Reviews() {
  const products = useSelector((store) => store.product.data);
  const [reviews, setReviews] = useState([]);
  const [tab, setTab] = useState('pending');
  const [message, setMessage] = useState('Loading reviews…');
  const [busy, setBusy] = useState('');

  const load = async () => {
    try {
      const { data } = await axios.get(`${Url}/api/rating/all`);
      setReviews(data);
      setMessage('');
    } catch {
      setMessage('Reviews could not be loaded. Refresh the page to try again.');
    }
  };
  useEffect(() => { load(); }, []);

  const change = async (review, body) => {
    setBusy(review._id);
    try {
      await axios.patch(`${Url}/api/rating/${review._id}`, { ...body, seen: review.updatedAt });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: error.response?.data?.message || 'The review was not changed.' });
    }
    await load();
    setBusy('');
  };

  const shown = reviews.filter((review) => tab === 'all' || statusOf(review) === tab);
  const toyName = (id) => (Array.isArray(products) ? products.find((p) => p._id === id)?.productName : '') || 'Toy no longer listed';

  return (
    <>
      <Helmet><title>Dashboard: Reviews</title></Helmet>
      <Container>
        <Typography variant="h4" gutterBottom>Reviews</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Every review is kept here. Only published ones appear on the website.
        </Typography>
        <Tabs value={tab} onChange={(event, value) => setTab(value)} sx={{ mb: 3 }} variant="scrollable">
          {TABS.map(([value, label]) => (
            <Tab key={value} value={value} label={`${label} (${reviews.filter((r) => value === 'all' || statusOf(r) === value).length})`} />
          ))}
        </Tabs>
        {message && <Typography>{message}</Typography>}
        {!message && shown.length === 0 && <Typography>No reviews here.</Typography>}
        <Stack spacing={2}>
          {shown.map((review) => {
            const status = statusOf(review);
            const canShowOnHome = status === 'published' && review.homeConsent && review.comment?.trim();
            return (
              <Card key={review._id} sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}>
                  <div>
                    <Typography variant="subtitle1">{toyName(review.productId)}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {review.userName} · {new Date(review.updatedAt).toLocaleDateString('en-IN')}
                    </Typography>
                  </div>
                  <Stack direction="row" gap={1} alignItems="center">
                    {review.homepage && <Chip size="small" color="primary" label="On home page" />}
                    <Chip size="small" color={status === 'published' ? 'success' : 'default'} label={TABS.find(([value]) => value === status)[1]} />
                  </Stack>
                </Stack>
                <Rating value={Number(review.rating)} readOnly sx={{ my: 1 }} />
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{review.comment || 'No written comment.'}</Typography>
                <Typography variant="body2" color="text.secondary" mt={1}>
                  {review.homeConsent ? 'Customer agreed to show this on the home page.' : 'Customer has not agreed to the home page.'}
                </Typography>
                <Stack direction="row" gap={1} mt={2} flexWrap="wrap">
                  {status !== 'published' && <Button variant="contained" disabled={busy === review._id} onClick={() => change(review, { status: 'published' })}>Publish</Button>}
                  {status !== 'hidden' && <Button variant="outlined" color="inherit" disabled={busy === review._id} onClick={() => change(review, { status: 'hidden' })}>Do not show</Button>}
                  {canShowOnHome && <Button variant="outlined" disabled={busy === review._id} onClick={() => change(review, { homepage: !review.homepage })}>{review.homepage ? 'Remove from home page' : 'Show on home page'}</Button>}
                </Stack>
              </Card>
            );
          })}
        </Stack>
      </Container>
    </>
  );
}
