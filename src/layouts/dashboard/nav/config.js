// The menu, grouped by the job being done.
const navConfig = [
  { heading: 'Today', items: [
    { title: 'Dashboard', path: '/dashboard/app', icon: 'eva:bar-chart-2-fill' },
    { title: 'Insights', path: '/dashboard/insights', icon: 'eva:flash-fill' },
    { title: 'Orders', path: '/dashboard/orders', icon: 'eva:shopping-bag-fill' },
    { title: 'Abandoned carts', path: '/dashboard/carts', icon: 'eva:shopping-cart-fill' },
  ] },
  { heading: 'Toys', items: [
    { title: 'All toys', path: '/dashboard/products', icon: 'eva:gift-fill' },
    { title: 'Stock', path: '/dashboard/inventory', icon: 'eva:cube-fill' },
    { title: 'Categories', path: '/dashboard/category', icon: 'eva:grid-fill' },
  ] },
  { heading: 'Customers', items: [
    { title: 'Customers', path: '/dashboard/user', icon: 'eva:people-fill' },
    { title: 'Toynique Credits', path: '/dashboard/credits', icon: 'eva:gift-outline' },
    { title: 'GST report', path: '/dashboard/gst', icon: 'eva:file-text-outline' },
    { title: 'Reviews', path: '/dashboard/reviews', icon: 'eva:star-fill' },
  ] },
  { heading: 'Website', items: [
    { title: 'Banners', path: '/dashboard/banner', icon: 'eva:image-fill' },
    { title: 'Blog', path: '/dashboard/blog', icon: 'eva:book-open-fill' },
    { title: 'Site health', path: '/dashboard/health', icon: 'eva:activity-fill', badge: 'health' },
    { title: 'Suggestions', path: '/dashboard/suggestions', icon: 'eva:bulb-fill' },
  ] },
];

export default navConfig;
