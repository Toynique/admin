// Price in paise, percentage in hundredths. Never invert a rounded percentage
// to reconstruct a manually entered sale price.
function units(input) {
  if (!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(String(input))) return NaN;
  const value = Math.round(Number(input) * 100);
  return Number.isSafeInteger(value * 10000) ? value : NaN;
}

export function changePrice(current, name, value) {
  const next = { ...current, [name]: value };
  if (name !== 'mrp') next.source = name;
  const mrp = units(next.mrp);
  if (next.source === 'discount') {
    const percent = units(next.discount);
    next.salePrice = mrp > 0 && percent < 10000
      ? String(Math.round(mrp * (10000 - percent) / 10000) / 100) : '';
  } else {
    const price = units(next.salePrice);
    next.discount = mrp > 0 && price > 0 && price <= mrp
      ? String(Math.round((mrp - price) * 10000 / mrp) / 100) : '';
  }
  return next;
}

export function readPrice(product = {}) {
  // Older records apply an extra offer after salePrice. Match checkout exactly.
  const { mrp, salePrice, discount = 0 } = product;
  const finalPrice = salePrice == null ? '' :
    (Math.round(salePrice * 100) - Math.ceil(salePrice * discount / 100) * 100) / 100;
  return {
    ...changePrice({ mrp: String(mrp ?? '') }, 'salePrice', String(finalPrice)),
    original: { mrp, salePrice, discount },
  };
}

export function savePrice(price) {
  const mrp = units(price.mrp);
  const sale = units(price.salePrice);
  if (!(mrp > 0 && sale >= 100 && sale <= mrp && units(price.discount) <= 10000)) return null;
  const { original } = price;
  if (original && Number(original.mrp) === Number(price.mrp) &&
      readPrice(original).salePrice === String(Number(price.salePrice))) return original;
  // The API's discount is an additional offer. The displayed markdown is
  // already included in salePrice and is derived again on reload.
  return { mrp: mrp / 100, salePrice: sale / 100, discount: 0 };
}
