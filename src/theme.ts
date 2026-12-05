import { createTheme } from '@mui/material/styles';

/** Paleta esqueumórfica leve (Oferta do Bairro) */
export const c = {
  // Chaves originais preservadas e mapeadas para a nova paleta
  azul: '#1a3f80',
  azulNoite: '#0d2a5c',
  azulClaro: '#eef3fb',
  laranja: '#f7861e',
  laranjaClaro: '#fff0dd',
  laranjaTexto: '#b85a05',
  verde: '#1f8a4c',
  verdeClaro: '#e3f5e8',
  grafite: '#16233d',
  cinza: '#6a7488',
  vermelho: '#c8321f',
  borda: '#dfd8c7',
  branco: '#fffcf5',

  // Tokens esqueumórficos explícitos
  navy: '#0d2a5c',
  navy2: '#1a3f80',
  navy3: '#0a2250',
  orange: '#f7861e',
  orange2: '#ff9f3d',
  orange3: '#e2700a',
  green: '#1f8a4c',
  green2: '#2aa35d',
  green3: '#17703c',
  tag: '#ffd83d',
  tag2: '#ffcb1f',
  tag3: '#f2b705',
  paper: '#fffcf5',
  paper2: '#f7f1e3',
  bg: '#f3f0e8',
  line: '#bcd3ea',
  margin: '#f0a3a3',
  ink: '#16233d',
  muted: '#6a7488',
  red: '#c8321f',
} as const;

export const sh = {
  hl: 'inset 0 1px 0 rgba(255,255,255,.85)',
  raised: 'inset 0 1px 0 rgba(255,255,255,.85), 0 1px 0 rgba(255,255,255,.7), 0 2px 0 rgba(13,42,92,.14), 0 5px 10px rgba(13,42,92,.16)',
  card: '0 1px 0 rgba(255,255,255,.9) inset, 0 1px 2px rgba(60,45,10,.18), 0 8px 18px rgba(60,45,10,.14)',
  inset: 'inset 0 2px 5px rgba(13,42,92,.22), inset 0 0 0 1px rgba(13,42,92,.10), 0 1px 0 rgba(255,255,255,.95)',
  pressed: 'inset 0 3px 7px rgba(0,0,0,.38), inset 0 0 0 1px rgba(0,0,0,.12), 0 1px 0 rgba(255,255,255,.6)',
  float: '0 2px 3px rgba(13,42,92,.2), 0 18px 40px rgba(13,42,92,.35)',
  pill: 'inset 0 1px 0 #fff, inset 0 -1px 0 rgba(13,42,92,.12), 0 1px 1px rgba(13,42,92,.18)',
} as const;

export const fonts = {
  title: "'Baloo 2', 'Nunito', system-ui, sans-serif",
  body: "'Nunito', system-ui, sans-serif",
  hand: "'Caveat', cursive",
} as const;

const heading = {
  fontFamily: fonts.title,
  fontWeight: 800,
  lineHeight: 1.08,
  color: c.navy,
  textShadow: '0 1px 0 rgba(255,255,255,.9)',
};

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

const glossyAfter = {
  content: '""',
  position: 'absolute',
  left: 2,
  right: 2,
  top: 1,
  height: '46%',
  borderRadius: '11px 11px 40% 40% / 11px 11px 8px 8px',
  background: 'linear-gradient(180deg, rgba(255,255,255,.38), rgba(255,255,255,.05))',
  pointerEvents: 'none',
  transition: 'opacity .08s',
} as const;

export const theme = createTheme({
  palette: {
    primary: { main: c.navy, dark: c.navy3, light: c.azulClaro, contrastText: '#ffffff' },
    secondary: { main: c.orange, light: c.orange2, dark: c.orange3, contrastText: '#ffffff' },
    success: { main: c.green, light: c.green2, dark: c.green3, contrastText: '#ffffff' },
    error: { main: c.red, contrastText: '#ffffff' },
    text: { primary: c.ink, secondary: c.muted },
    divider: c.borda,
    background: { default: c.bg, paper: c.paper },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: fonts.body,
    fontSize: 16,
    h1: { ...heading, fontSize: 28 },
    h2: { ...heading, fontSize: 24 },
    h3: { ...heading, fontSize: 22 },
    h4: { ...heading, fontSize: 20 },
    h5: { ...heading, fontSize: 19 },
    h6: { ...heading, fontSize: 18 },
    sec: { ...heading, fontSize: 21, display: 'block' },
    price: { fontFamily: fonts.title, fontWeight: 800, lineHeight: 0.95, color: c.ink, display: 'block' },
    body1: { fontSize: 16, fontWeight: 600, lineHeight: 1.35 },
    body2: { fontSize: 14.5, fontWeight: 600, lineHeight: 1.3 },
    caption: { fontSize: 12.5, fontWeight: 700, lineHeight: 1.25 },
    button: { fontFamily: fonts.body, fontWeight: 800, textTransform: 'none', fontSize: 16, lineHeight: 1.15 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontFamily: fonts.body,
          fontSize: 16,
          fontWeight: 600,
          lineHeight: 1.35,
          color: c.ink,
          backgroundColor: c.bg,
          WebkitTapHighlightColor: 'transparent',
          WebkitFontSmoothing: 'antialiased',
        },
        a: { color: c.navy },
        ':focus-visible': { outline: `3px solid ${c.orange}`, outlineOffset: 2 },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true, variant: 'contained' },
      styleOverrides: {
        root: {
          position: 'relative',
          minHeight: 48,
          borderRadius: 12,
          gap: 8,
          padding: '8px 16px',
          fontWeight: 800,
          border: 0,
          transition: 'transform .08s, box-shadow .08s',
          '&:active': {
            transform: 'translateY(3px)',
          },
          '&:active::after': {
            opacity: 0,
          },
          '&.Mui-disabled': {
            opacity: 0.55,
            transform: 'none',
          },
        },
        outlined: {
          border: 0,
          color: c.navy,
          background: 'linear-gradient(180deg, #ffffff, #f0ecdf)',
          boxShadow: sh.raised,
          textShadow: '0 1px 0 #fff',
          '&:hover': {
            border: 0,
            background: 'linear-gradient(180deg, #ffffff, #f6f2e7)',
            boxShadow: sh.raised,
          },
          '&:active': {
            background: 'linear-gradient(180deg, #e9e4d6, #f4f0e4)',
            boxShadow: sh.pressed,
          },
        },
        text: {
          color: c.navy,
          minHeight: 44,
          '&:active': { transform: 'translateY(1px)' },
        },
        startIcon: { margin: 0 },
      },
      variants: [
        {
          props: { variant: 'contained', color: 'primary' },
          style: {
            color: '#fff',
            background: `linear-gradient(180deg, #2a5aa8, ${c.navy2} 50%, ${c.navy3})`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,0,0,.25), 0 3px 0 #061738, 0 7px 10px rgba(13,42,92,.3)',
            textShadow: '0 -1px 0 rgba(0,0,0,.4)',
            '&::after': glossyAfter,
            '&:hover': {
              background: `linear-gradient(180deg, #3266b8, ${c.navy2} 50%, ${c.navy3})`,
            },
            '&:active': {
              background: `linear-gradient(180deg, ${c.navy3}, ${c.navy2})`,
              boxShadow: sh.pressed,
            },
          },
        },
        {
          props: { variant: 'contained', color: 'secondary' },
          style: {
            color: '#fff',
            background: `linear-gradient(180deg, ${c.orange2}, ${c.orange} 55%, ${c.orange3})`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55), inset 0 -2px 0 rgba(120,50,0,.22), 0 3px 0 #b85a05, 0 7px 10px rgba(184,90,5,.32)',
            textShadow: '0 -1px 0 rgba(120,50,0,.4)',
            '&::after': glossyAfter,
            '&:hover': {
              background: `linear-gradient(180deg, #ffab52, ${c.orange} 55%, ${c.orange3})`,
            },
            '&:active': {
              background: `linear-gradient(180deg, ${c.orange3}, ${c.orange})`,
              boxShadow: sh.pressed,
            },
          },
        },
        {
          props: { variant: 'contained', color: 'success' },
          style: {
            color: '#fff',
            background: `linear-gradient(180deg, ${c.green2}, ${c.green} 55%, ${c.green3})`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45), inset 0 -2px 0 rgba(0,0,0,.18), 0 3px 0 #0f5a2e, 0 7px 10px rgba(15,90,46,.3)',
            textShadow: '0 -1px 0 rgba(0,0,0,.3)',
            '&::after': glossyAfter,
            '&:hover': {
              background: `linear-gradient(180deg, #30b266, ${c.green} 55%, ${c.green3})`,
            },
            '&:active, &[aria-pressed="true"]': {
              transform: 'translateY(3px)',
              background: `linear-gradient(180deg, ${c.green3}, ${c.green})`,
              boxShadow: `${sh.pressed}, 0 0 0 #0f5a2e`,
              '&::after': { opacity: 0 },
            },
          },
        },
        { props: { size: 'compact' }, style: { minHeight: 44, fontSize: 15, borderRadius: 12, padding: '6px 14px' } },
        {
          props: { variant: 'outlined', color: 'error' },
          style: {
            color: c.red,
            background: 'linear-gradient(180deg, #fff8f7, #f5e5e2)',
            boxShadow: sh.raised,
            '&:active': { background: 'linear-gradient(180deg, #ebd6d2, #f5e7e4)', boxShadow: sh.pressed },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          minWidth: 44,
          minHeight: 44,
          transition: 'transform .08s, box-shadow .08s',
          '&:active': { transform: 'translateY(2px)' },
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: 0,
          borderRadius: 16,
          background: `linear-gradient(180deg, #ffffff, ${c.paper2})`,
          boxShadow: sh.card,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 800,
          fontSize: 14,
          minHeight: 44,
          height: 44,
          borderRadius: 22,
          paddingLeft: 4,
          paddingRight: 4,
          color: c.navy,
          background: 'linear-gradient(180deg, #fff, #efebdd)',
          boxShadow: sh.raised,
          textShadow: '0 1px 0 #fff',
          transition: 'transform .08s, box-shadow .08s',
          '&:hover': {
            background: 'linear-gradient(180deg, #fff, #f4f0e4)',
          },
          '&:active': {
            transform: 'translateY(2px)',
            boxShadow: sh.pressed,
          },
          '&[aria-pressed="true"]': {
            color: '#fff',
            background: `linear-gradient(180deg, ${c.navy3}, ${c.navy2})`,
            boxShadow: sh.pressed,
            textShadow: '0 -1px 0 rgba(0,0,0,.4)',
            transform: 'translateY(1px)',
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          fontSize: 16,
          minHeight: 48,
          background: 'linear-gradient(180deg, #eceae2, #fbfaf6 40%)',
          boxShadow: sh.inset,
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.orange, borderWidth: 2 },
        },
        notchedOutline: { borderColor: 'transparent', borderWidth: 1 },
        input: { '&::placeholder': { color: '#7b8498', opacity: 1 } },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: 16, fontWeight: 700, color: c.muted } } },
    MuiBottomNavigation: {
      styleOverrides: {
        root: {
          height: 78,
          background: 'linear-gradient(180deg, #fdfcf8, #e7e2d4)',
          boxShadow: '0 -1px 0 rgba(255,255,255,.9), 0 -1px 0 1px rgba(60,45,10,.13), 0 -6px 14px rgba(60,45,10,.08)',
          padding: '6px 8px 10px',
          gap: 4,
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          minWidth: 56,
          minHeight: 54,
          padding: '4px 2px',
          borderRadius: 14,
          color: '#4a5b7c',
          gap: 2,
          transition: 'background .12s, box-shadow .12s',
          '&.Mui-selected': {
            color: c.navy,
            background: 'linear-gradient(180deg, #d3d9e6, #e9edf5)',
            boxShadow: sh.pressed,
          },
        },
        label: {
          fontSize: 11.5,
          fontWeight: 800,
          fontFamily: fonts.body,
          '&.Mui-selected': { fontSize: 11.5 },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 800,
          fontSize: 16,
          color: c.muted,
          minHeight: 48,
          lineHeight: 1.15,
          flex: 1,
          padding: '10px 6px',
          '&.Mui-selected': { color: c.navy },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 4, borderRadius: 2, backgroundColor: c.orange },
        root: { borderBottom: `1.5px solid ${c.borda}` },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(180deg, #e5e0d2, #f1ede2)',
          boxShadow: sh.inset,
          borderRadius: 16,
          padding: 4,
          gap: 4,
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 800,
          fontSize: 15,
          color: c.navy,
          border: 'none',
          borderRadius: '12px !important',
          minHeight: 44,
          flex: 1,
          '&.Mui-selected, &.Mui-selected:hover': {
            background: `linear-gradient(180deg, ${c.navy3}, ${c.navy2})`,
            color: '#fff',
            boxShadow: sh.pressed,
            textShadow: '0 -1px 0 rgba(0,0,0,.4)',
          },
        },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { padding: 8, minWidth: 44, minHeight: 44 } } },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          fontSize: 15,
          fontWeight: 700,
          background: `linear-gradient(180deg, ${c.navy2}, ${c.navy3})`,
          boxShadow: sh.float,
          borderRadius: 14,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
          background: 'linear-gradient(180deg, #fffefa, #f6f1e2)',
          boxShadow: `inset 0 2px 0 #fff, inset 0 0 0 1px rgba(255,255,255,.6), 0 0 0 1px rgba(13,42,92,.25), ${sh.float}`,
        },
      },
      defaultProps: {
        slotProps: {
          backdrop: {
            sx: {
              backgroundColor: 'rgba(10,30,70,.48)',
              backdropFilter: 'blur(2px) saturate(.85)',
              WebkitBackdropFilter: 'blur(2px)',
            },
          },
        },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { ...heading, fontSize: 22 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 48, fontSize: 16, fontWeight: 700 } } },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          height: 16,
          borderRadius: 9,
          background: 'linear-gradient(180deg, #dce2ee, #eef2f9)',
          boxShadow: sh.inset,
        },
        bar: {
          borderRadius: 9,
          background: `linear-gradient(180deg, ${c.orange2}, ${c.orange} 55%, ${c.orange3})`,
        },
      },
    },
  },
});
