/**
 * FONTE ÚNICA dos design tokens do Oferta do Bairro.
 * theme.css é gerado a partir deste arquivo: `npm run tema:css`.
 * Nunca use cor/sombra/fonte literal em componentes: use `c`, `sh`, `fonts` ou `var(--token)`.
 */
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

export const radii = { s: 10, m: 14, l: 20 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Mapa token CSS -> valor (gerador do theme.css). */
export const cssVars: Record<string, string> = {
  '--navy': c.navy, '--navy-2': c.navy2, '--navy-3': c.navy3,
  '--orange': c.orange, '--orange-2': c.orange2, '--orange-3': c.orange3,
  '--green': c.green, '--green-2': c.green2, '--green-3': c.green3,
  '--bg': c.bg, '--paper': c.paper, '--paper-2': c.paper2,
  '--line': c.line, '--margin': c.margin,
  '--tag': c.tag, '--tag-2': c.tag2, '--tag-3': c.tag3,
  '--ink': c.ink, '--muted': c.muted, '--red': c.red, '--old-price': c.red,
  '--f-title': fonts.title, '--f-body': fonts.body, '--f-hand': fonts.hand,
  '--r-s': radii.s + 'px', '--r-m': radii.m + 'px', '--r-l': radii.l + 'px',
  '--sp-xs': spacing.xs + 'px', '--sp-sm': spacing.sm + 'px', '--sp-md': spacing.md + 'px', '--sp-lg': spacing.lg + 'px', '--sp-xl': spacing.xl + 'px',
  '--hl': sh.hl,
  '--sh-raised': sh.raised, '--sh-card': sh.card, '--sh-inset': sh.inset,
  '--sh-pressed': sh.pressed, '--sh-float': sh.float, '--sh-pill': sh.pill,
};
