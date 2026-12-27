export function productIssue({ mrp, salePrice, discount, sku }, products, id) {
  const decimal = (value) => /^\d+(?:\.\d{1,2})?$/.test(String(value)) && Number.isSafeInteger(Math.round(Number(value) * 100));
  if (![mrp, salePrice].every(decimal) || Number(salePrice) <= 0 || Number(salePrice) > Number(mrp)) {
    return 'Enter a positive sale price no higher than MRP, with up to two decimal places.';
  }
  if (!decimal(discount) || Number(discount) > 100) return 'Enter a discount from 0 to 100%.';
  const normalized = String(sku ?? '').trim().toLowerCase();
  if (!normalized) return 'Enter a SKU.';
  if (products.some((item) => item._id !== id && String(item.sku ?? '').trim().toLowerCase() === normalized)) {
    return 'Another product already uses this SKU.';
  }
  return '';
}
