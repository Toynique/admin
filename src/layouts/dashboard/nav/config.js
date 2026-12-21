// component
import SvgColor from '../../../components/svg-color';

// ----------------------------------------------------------------------

const icon = (name) => <SvgColor src={`/assets/icons/navbar/${name}.svg`} sx={{ width: 1, height: 1 }} />;

const navConfig = [
  { title: 'dashboard', path: '/dashboard/app', icon: icon('ic_analytics') },
  { title: 'orders', path: '/dashboard/orders', icon: icon('ic_order') },
  { title: 'user', path: '/dashboard/user', icon: icon('ic_user') },
  { title: 'product', path: '/dashboard/products', icon: icon('ic_cart') },
  { title: 'inventory', path: '/dashboard/inventory', icon: icon('ic_category') },
  { title: 'category', path: '/dashboard/category', icon: icon('ic_category') },
  { title: 'blog', path: '/dashboard/blog', icon: icon('ic_blog') },
  { title: 'banner', path: '/dashboard/banner', icon: icon('ic_banner') },
];

export default navConfig;
