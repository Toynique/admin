import { Helmet } from 'react-helmet-async';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Container, Stack, Typography } from '@mui/material';
import { productdata } from '../redux/slice/product';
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
    <Container>
      <Helmet><title>Product details | Toynique Admin</title></Helmet>
      <Stack spacing={2}>
        <Stack direction="row" spacing={2}>
          <Button component={Link} to="/dashboard/products">Back to products</Button>
          <Button disabled={isLoading} onClick={() => dispatch(productdata())}>Refresh</Button>
        </Stack>
        {isLoading ? <Typography role="status">Loading product…</Typography> :
          isError ? <Alert severity="error">Catalogue unavailable. Refresh to retry.</Alert> :
          !product ? <Alert severity="warning">Product not found in the loaded catalogue. Refresh to check again.</Alert> : (
            <>
              <Typography variant="h4">{display(product.productName)}</Typography>
              <Typography>{display(product.shortDescription)}</Typography>
              <div className="row">
                {Array.from(new Set(images)).map((url) => (
                  <div className="col-6 col-md-3 mb-3" key={url}>
                    <img src={url} alt={display(product.altTag || product.productName)} loading="lazy"
                      referrerPolicy="no-referrer" className="border rounded w-100 img-fluid" />
                  </div>
                ))}
                {!images.length && <Typography color="text.secondary">No valid product images available.</Typography>}
              </div>
              <div className="table-responsive">
                <table className="table"><tbody>
                  {fields.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{display(value)}</td></tr>)}
                </tbody></table>
              </div>
              {[['Description', product.description], ['Key features', product.keyFeature],
                ['Specification', product.specification], ['Other information', product.otherInfo]].map(([label, value]) => (
                <div key={label}>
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
