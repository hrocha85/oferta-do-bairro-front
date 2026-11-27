import { createTheme } from '@mui/material/styles';

/** Cores da paleta.md (Marketing). Laranja SEMPRE com texto grafite/azul-noite por cima. */
export const c = {
  azul: '#1450B4',
  azulNoite: '#0B2F6E',
  azulClaro: '#EAF1FD',
  laranja: '#F7861E',
  laranjaClaro: '#FFF0E2',
  laranjaTexto: '#A84400',
  verde: '#13703A',
  verdeClaro: '#E3F5E8',
  grafite: '#1F2933',
  cinza: '#4A5563',
  vermelho: '#B42318',
  borda: '#D5DCE6',
  branco: '#FFFFFF',
} as const;

const titulo = "'Baloo 2', system-ui, sans-serif";
const texto = "'Atkinson Hyperlegible', system-ui, sans-serif";
const heading = { fontFamily: titulo, fontWeight: 800, lineHeight: 1.1, color: c.azulNoite };

declare module '@mui/material/styles' {
  interface TypographyVariants { price: React.CSSProperties; sec: React.CSSProperties }
  interface TypographyVariantsOptions { price?: React.CSSProperties; sec?: React.CSSProperties }
}
declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides { price: true; sec: true }
}
declare module '@mui/material/Button' {
  interface ButtonPropsSizeOverrides { compact: true }
}

export const theme = createTheme({
  palette: {
    primary: { main: c.azul, dark: c.azulNoite, light: c.azulClaro, contrastText: c.branco },
    // contrastText grafite: branco sobre laranja reprova (2,5:1)
    secondary: { main: c.laranja, light: c.laranjaClaro, dark: c.laranjaTexto, contrastText: c.grafite },
    success: { main: c.verde, light: c.verdeClaro, contrastText: c.branco },
    error: { main: c.vermelho, contrastText: c.branco },
    text: { primary: c.grafite, secondary: c.cinza },
    divider: c.borda,
    background: { default: c.branco, paper: c.branco },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: texto,
    fontSize: 18,
    h1: { ...heading, fontSize: 30 },
    h2: { ...heading, fontSize: 28 },
    h3: { ...heading, fontSize: 26 },
    h4: { ...heading, fontSize: 24 },
    h5: { ...heading, fontSize: 23 },
    h6: { ...heading, fontSize: 21 },
    sec: { ...heading, fontSize: 23, display: 'block' },
    price: { fontFamily: titulo, fontWeight: 800, lineHeight: 1, color: c.azulNoite, display: 'block' },
    body1: { fontSize: 19, lineHeight: 1.3 },
    body2: { fontSize: 17, lineHeight: 1.3 },
    caption: { fontSize: 15, lineHeight: 1.25 },
    button: { fontFamily: texto, fontWeight: 700, textTransform: 'none', fontSize: 20, lineHeight: 1.15 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontSize: 19, lineHeight: 1.3, color: c.grafite, WebkitTapHighlightColor: 'transparent' },
        a: { color: c.azul },
        ':focus-visible': { outline: `3px solid ${c.laranja}`, outlineOffset: 2 },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: false } },
    MuiButton: {
      defaultProps: { disableElevation: true, variant: 'contained' },
      styleOverrides: {
        root: { minHeight: 60, borderRadius: 16, gap: 10, padding: '8px 16px' },
        outlined: { borderWidth: 2.5, background: c.branco, color: c.azulNoite, borderColor: c.azul, '&:hover': { borderWidth: 2.5 } },
        startIcon: { margin: 0 },
      },
      variants: [
        { props: { size: 'compact' }, style: { minHeight: 52, fontSize: 18, borderRadius: 14 } },
        { props: { variant: 'outlined', color: 'error' }, style: { color: c.vermelho, borderColor: c.vermelho } },
      ],
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 48, minHeight: 48 } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: `2px solid ${c.borda}`, borderRadius: 18 } },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 700, fontSize: 17, height: 40, borderRadius: 99 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 16, fontSize: 20, minHeight: 56, background: c.branco },
        notchedOutline: { borderWidth: 2.5, borderColor: c.cinza },
        input: { '&::placeholder': { color: c.cinza, opacity: 1 } },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: 18, color: c.cinza } } },
    MuiBottomNavigation: { styleOverrides: { root: { height: 86, borderTop: `2px solid ${c.borda}`, padding: '6px 2px 14px' } } },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          minWidth: 0, padding: 0, margin: '0 2px', borderRadius: 12, color: c.cinza, gap: 3,
          '&.Mui-selected': { color: c.azulNoite, background: c.azulClaro },
        },
        label: { fontSize: 15.5, fontWeight: 700, '&.Mui-selected': { fontSize: 15.5 } },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 700, fontSize: 18, color: c.cinza, minHeight: 56, lineHeight: 1.15, flex: 1, padding: '10px 4px', '&.Mui-selected': { color: c.azulNoite } },
      },
    },
    MuiTabs: { styleOverrides: { indicator: { height: 5, backgroundColor: c.laranja }, root: { borderBottom: `2px solid ${c.borda}` } } },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', fontWeight: 700, fontSize: 18, color: c.azulNoite, border: 'none', borderRadius: '12px !important', minHeight: 48, flex: 1,
          '&.Mui-selected, &.Mui-selected:hover': { background: c.azul, color: c.branco },
        },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { padding: 7 } } },
    MuiSnackbarContent: { styleOverrides: { root: { fontSize: 18, background: c.grafite, borderRadius: 14 } } },
    MuiDialogTitle: { styleOverrides: { root: { ...heading, fontSize: 24 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 56, fontSize: 19 } } },
    MuiLinearProgress: { styleOverrides: { root: { height: 18, borderRadius: 9, background: c.azulClaro, border: '2px solid #C9D5EA' }, bar: { background: c.azul } } },
  },
});
