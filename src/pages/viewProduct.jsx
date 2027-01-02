import { Helmet } from 'react-helmet-async';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Container, Stack, Typography } from '@mui/material';
import { productdata } from '../redux/slice/product';
import PageHead from '../components/page/PageHead';
import { readPrice } from '../utils/productPricing';

function display(value) {
  return typeof value === 'string' && value.trim() ? value : Number.isFinite(value) ? String(value) : 'Unavailable';
}

function imageUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export default function ViewProduct() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { data, isLoading, isError } = useSelector((state) => state.product);
  const product = data.find((item) => item._id === id);
  const images = product ? [product.thumbnailImage, ...(Array.isArray(product.images) ? product.images : [])]
    .map(imageUrl).filter(Boolean) : [];
  const price = product ? readPrice(product) : {};
  const fields = product ? [
    ['MRP', price.mrp], ['Sale price', price.salePrice], ['Discount (%)', price.discount],
    ['Category', product.category], ['Subcategory', product.subcategory], ['Character', product.character],
    ['Subcharacter', product.subcharacter], ['Total stock', product.totalProduct],
    ['Available stock', Number.isSafeInteger(product.remainingProduct) && product.remainingProduct >= 0 ? product.remainingProduct : null],
    ['Height', product.productSize?.height], ['Width', product.productSize?.width],
    ['Depth', product.productSize?.depth], ['Measurement', product.productSize?.measurement],
    ['Replacement (days)', product.replacement], ['Batch', product.batch], ['SKU', product.sku],
    ['Slug', product.slug],
  ] : [];

  return (
    <Container maxWidth="xl">
      <Helmet><title>Product details | Toynique Admin</title></Helmet>
      <Stack spacing={2}>
        <PageHead title={product ? display(product.productName) : 'Toy details'} note={product ? display(product.shortDescription) : ''}>
          <Button component={Link} to="/dashboard/products">Back to all toys</Button>
          <Button variant="outlined" disabled={isLoading} onClick={() => dispatch(productdata())}>Refresh</Button>
          {product && <Button variant="contained" component={Link} to={`/dashboard/updateproduct/${product._id}`}>Edit toy</Button>}
        </PageHead>
        {isLoading ? <Typography role="status">Loading product…</Typography> :
          isError ? <Alert severity="error">Catalogue unavailable. Refresh to retry.</Alert> :
          !product ? <Alert severity="warning">Product not found in the loaded catalogue. Refresh to check again.</Alert> : (
            <>
              <div className="tq-photos">
                {Array.from(new Set(images)).map((url) => (
                  <img key={url} src={url} alt={display(product.altTag || product.productName)} loading="lazy" referrerPolicy="no-referrer" />
                ))}
              </div>
              {!images.length && <Typography color="text.secondary">No valid product images available.</Typography>}
              <div className="tq-panel">
                <dl className="tq-facts" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))' }}>
                  {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{display(value)}</dd></div>)}
                </dl>
              </div>
              {[['Description', product.description], ['Key features', product.keyFeature],
                ['Specification', product.specification], ['Other information', product.otherInfo]].map(([label, value]) => (
                <div key={label} className="tq-panel">
                  <Typography variant="h6">{label}</Typography>
                  <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{display(value)}</Typography>
                </div>
              ))}
            </>
          )}
      </Stack>
    </Container>
  );
}
