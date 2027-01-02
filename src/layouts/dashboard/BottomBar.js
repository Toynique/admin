import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import { Box } from '@mui/material';
import Iconify from '../../components/iconify';

const ITEMS = [
  ['Home', '/dashboard/app', 'eva:home-fill'],
  ['Orders', '/dashboard/orders', 'eva:shopping-bag-fill'],
  ['Toys', '/dashboard/products', 'eva:gift-fill'],
  ['Insights', '/dashboard/insights', 'eva:flash-fill'],
];
const item = { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', py: 1, border: 0, background: 'none', color: '#7A6255', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, textDecoration: 'none', '&.active': { color: '#6B3018', boxShadow: 'inset 0 3px 0 #E9B44C' } };

BottomBar.propTypes = { onMore: PropTypes.func };

// Thumb-reach shortcuts on phones and tablets.
export default function BottomBar({ onMore }) {
  return (
    <Box component="nav" aria-label="Shortcuts" sx={{ display: { xs: 'flex', lg: 'none' }, position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1100, bgcolor: '#fff', borderTop: '1px solid #EADFD0', pb: 'env(safe-area-inset-bottom)' }}>
      {ITEMS.map(([label, path, icon]) => (
        <Box key={path} component={NavLink} to={path} sx={item}><Iconify icon={icon} width={22} />{label}</Box>
      ))}
      <Box component="button" type="button" onClick={onMore} sx={{ ...item, cursor: 'pointer' }}><Iconify icon="eva:menu-2-fill" width={22} />More</Box>
    </Box>
  );
}
