import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Container, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ProductDataList from '../sections/@dashboard/products/ProductDataList';
import PageHead from '../components/page/PageHead';
import { productdata } from '../redux/slice/product';

function filterProducts(products, category, search) {
  const term = search.trim().toLowerCase();
  return products.filter((item) => {
    if (category && item.category !== category) return false;
    if (!term) return true;
    return [item.productName, item.sku, item.category, item.subcategory, item.subCategory,
      item.character, item.subcharacter, item.shortDescription, item.description]
      .some((field) => String(field ?? '').toLowerCase().includes(term));
  });
}

export default function ProductsPage() {
  const dispatch = useDispatch();
  const { data, isLoading, isError } = useSelector((state) => state.product);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const categories = useMemo(() => {
    const names = data.map((item) => item.category).filter(Boolean);
    if (category) names.push(category);
    return Array.from(new Set(names)).sort();
  }, [data, category]);
  const matches = useMemo(() => filterProducts(data, category, search), [data, category, search]);

  return (
    <Container maxWidth="xl">
      <Helmet><title>Products | Toynique Admin</title></Helmet>
      <Stack spacing={2}>
        <PageHead title="All toys" note="Your catalogue, with price and stock at a glance.">
          <Button variant="contained" component={Link} to="/dashboard/add-product">Add a toy</Button>
        </PageHead>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField fullWidth type="search" label="Search products or SKU" size="small"
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <TextField select fullWidth label="Category" size="small" value={category}
            onChange={(event) => setCategory(event.target.value)}>
            <MenuItem value="">All categories</MenuItem>
            {categories.map((name) => <MenuItem key={name} value={name}>{name}</MenuItem>)}
          </TextField>
          <Button disabled={!search && !category} onClick={() => { setSearch(''); setCategory(''); }}>Clear</Button>
          <Button variant="outlined" disabled={isLoading} onClick={() => dispatch(productdata())}>
            {isError ? 'Retry' : 'Refresh'}
          </Button>
        </Stack>
        {isLoading && <Typography role="status">Loading catalogue…</Typography>}
        {isError && <Alert severity="error">Could not load the catalogue. Retry to refresh products.</Alert>}
        {!isLoading && !isError && (
          <>
            <Typography role="status">{matches.length} of {data.length} products</Typography>
            {matches.length ? <ProductDataList data={matches} /> : (
              <Alert severity="info">{data.length ? 'No products match these filters.' : 'No products in the catalogue.'}</Alert>
            )}
          </>
        )}
      </Stack>
    </Container>
  );
}
