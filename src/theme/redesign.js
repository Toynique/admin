// The Toynique admin look: flat bordered panels, calm tables, clear status chips. Applies to every screen.
export default function redesign(theme) {
  const line = '1px solid #E7E2DA';
  return {
    MuiCssBaseline: { styleOverrides: { body: { backgroundColor: '#FBF7F0' } } },
    MuiCard: { styleOverrides: { root: { boxShadow: 'none', border: line, borderRadius: 14, position: 'relative', zIndex: 0 } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, minHeight: 38, boxShadow: 'none' } } },
    MuiTableContainer: { styleOverrides: { root: { background: '#fff', border: line, borderRadius: 14 } } },
    MuiTableHead: { styleOverrides: { root: { background: '#FAF8F4' } } },
    MuiTableRow: { styleOverrides: { root: { '&.MuiTableRow-hover:hover, tbody &:hover': { backgroundColor: '#FCF7EC' } } } },
    MuiTableCell: { styleOverrides: { head: { color: '#6B645B', background: 'transparent', fontSize: 13, fontWeight: 700, borderBottom: line }, root: { borderBottom: '1px solid #F0ECE5' } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10, background: '#fff' } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999, fontWeight: 700 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
    MuiTypography: { ...theme.components?.MuiTypography, styleOverrides: { h4: { fontFamily: '"Young Serif", Georgia, serif', fontWeight: 400, color: '#3A1D10' }, paragraph: { marginBottom: theme.spacing(2) }, gutterBottom: { marginBottom: theme.spacing(1) } } },
  };
}
