import PropTypes from 'prop-types';
import { NavLink as RouterLink } from 'react-router-dom';
// @mui
import { Box, List, ListItemText, ListSubheader } from '@mui/material';
//
import Iconify from '../iconify';
import { StyledNavItem, StyledNavItemIcon } from './styles';

// ----------------------------------------------------------------------

NavSection.propTypes = {
  data: PropTypes.array,
  badges: PropTypes.object,
};

export default function NavSection({ data = [], badges = {}, ...other }) {
  return (
    <Box {...other}>
      {data.map((group) => (
        <List
          key={group.heading}
          sx={{ px: 1.5, py: 0.5 }}
          subheader={<ListSubheader disableSticky sx={{ bgcolor: 'transparent', color: '#C89F86', lineHeight: '32px', px: 1.5 }}>{group.heading}</ListSubheader>}
        >
          {group.items.map((item) => (
            <StyledNavItem key={item.path} component={RouterLink} to={item.path}>
              <StyledNavItemIcon><Iconify icon={item.icon} width={20} /></StyledNavItemIcon>
              <ListItemText disableTypography primary={item.title} />
              {badges[item.badge] > 0 && (
                <Box component="span" aria-label={`${badges[item.badge]} unresolved`} sx={{ mr: 1.5, px: 1, borderRadius: 99, bgcolor: '#D93025', color: '#fff', fontSize: 12, fontWeight: 700 }}>
                  {badges[item.badge]}
                </Box>
              )}
            </StyledNavItem>
          ))}
        </List>
      ))}
    </Box>
  );
}
