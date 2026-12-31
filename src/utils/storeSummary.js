export function summarize(orders, catalog) {
  const count = orders.value?.data?.totalOrder;
  const products = catalog.value?.data;
  const valid = Array.isArray(products) && products.every((product) => product?._id);
  const verified = valid ? products.filter(({ remainingProduct: stock }) => Number.isSafeInteger(stock) && stock >= 0) : [];
  const lowStock = verified.filter((product) => product.remainingProduct <= 5)
    .sort((a, b) => a.remainingProduct - b.remainingProduct);
  return {
    lowStock,
    orders: Number.isSafeInteger(count) && count >= 0 ? count : null,
    products: valid ? products.length : null,
    low: valid ? lowStock.length : null,
    review: valid ? products.length - verified.length : null,
  };
}

