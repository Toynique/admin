// @mui
import { styled } from '@mui/material/styles';
import { ListItemIcon, ListItemButton } from '@mui/material';

// ----------------------------------------------------------------------

export const StyledNavItem = styled((props) => <ListItemButton disableGutters {...props} />)(({ theme }) => ({
  ...theme.typography.body2,
  height: 44,
  marginBottom: 2,
  paddingLeft: 4,
  color: '#D5DCE4',
  borderRadius: 10,
  '&:hover': { backgroundColor: 'rgba(255,255,255,.08)' },
  '&.active': { backgroundColor: '#F2C14E', color: '#2B1B0E', fontWeight: 700 },
}));

export const StyledNavItemIcon = styled(ListItemIcon)({
  width: 22,
  height: 22,
  minWidth: 22,
  margin: '0 12px 0 8px',
  color: 'inherit',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});
