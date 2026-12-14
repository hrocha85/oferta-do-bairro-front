import { c, fonts, sh } from '../theme';

export interface PontoPx { id: string; x: number; y: number }
export interface GrupoPins { ids: string[]; x: number; y: number }

/**
 * Agrupa pinos que ficariam sobrepostos na tela (distância em pixels menor que `raioPx`).
 * Os ids em `fixos` (ex.: a loja selecionada) nunca entram num grupo: ficam sempre como pino próprio.
 */
export function agruparPorProximidade(pontos: readonly PontoPx[], raioPx: number, fixos: ReadonlySet<string> = new Set()): GrupoPins[] {
  const grupos: GrupoPins[] = [];
  const abertos: GrupoPins[] = [];
  for (const p of pontos) {
    if (fixos.has(p.id)) {
      grupos.push({ ids: [p.id], x: p.x, y: p.y });
      continue;
    }
    const alvo = abertos.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < raioPx);
    if (alvo) {
      const n = alvo.ids.length;
      alvo.x = (alvo.x * n + p.x) / (n + 1);
      alvo.y = (alvo.y * n + p.y) / (n + 1);
      alvo.ids.push(p.id);
    } else {
      const g = { ids: [p.id], x: p.x, y: p.y };
      grupos.push(g);
      abertos.push(g);
    }
  }
  return grupos;
}

/** Bolha que representa várias lojas próximas; tocar nela amplia o mapa até separá-las. */
export function criarElementoGrupo(qtdLojas: number): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'odb-map-cluster';
  btn.setAttribute('aria-label', `${qtdLojas} mercados nesta região. Toque para ampliar.`);
  btn.style.display = 'inline-flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.width = '44px';
  btn.style.height = '44px';
  btn.style.borderRadius = '50%';
  btn.style.boxSizing = 'border-box';
  btn.style.border = `3px solid ${c.paper}`;
  btn.style.background = c.navy;
  btn.style.color = c.paper;
  btn.style.fontFamily = fonts.title;
  btn.style.fontWeight = '800';
  btn.style.fontSize = '17px';
  btn.style.lineHeight = '1';
  btn.style.boxShadow = `0 0 0 2px ${c.navy}, ${sh.raised}`;
  btn.style.cursor = 'pointer';
  btn.style.padding = '0';
  btn.style.touchAction = 'manipulation';
  btn.style.setProperty('-webkit-tap-highlight-color', 'transparent');
  btn.style.zIndex = '3';
  btn.textContent = String(qtdLojas);
  return btn;
}
