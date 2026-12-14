import { arteLojaPorId } from '../data/arteLoja';
import { logoPublicoMercado } from '../data/lojaVerificacao';
import { logoDaLoja } from '../data/logosRedes';
import type { Mercado } from '../data/types';
import { c, fonts, sh } from '../theme';

export type PontoMapa = {
  m: Mercado;
  ofertasCount: number;
  destaque?: boolean;
  selecionado?: boolean;
};

const COR_POR_ARTE: Record<string, string> = {
  storeOrangePlain: c.orange,
  storeGreenPlain: c.green,
  storeBluePlain: c.navy2,
  storeRedPlain: c.red,
};

const COR_POR_REDE: [RegExp, string][] = [
  [/assa[ií]/i, c.orange],
  [/atacad[aã]o/i, c.green],
  [/extra/i, c.red],
  [/krill/i, c.navy2],
  [/fort/i, c.navy],
  [/colosso/i, c.orange3],
  [/varandas/i, c.green3],
  [/babaloo/i, c.red],
  [/viva\s*la\s*fruta/i, c.green2],
];

const PREFIXOS_GENERICOS = /^(supermercado|mercado|mercadinho|emp[oó]rio|rede)\s+/i;

/** Cor de destaque da loja para o pino no mapa (sempre usando tokens do tema). */
export function corPinoLoja(m: Pick<Mercado, 'id' | 'rede' | 'nome'>): string {
  const chave = `${m.rede ?? ''} ${m.nome}`.trim();
  for (const [re, cor] of COR_POR_REDE) {
    if (re.test(chave)) return cor;
  }
  const arte = arteLojaPorId(m.rede ?? m.id);
  return COR_POR_ARTE[arte] ?? c.navy2;
}

/** Inicial exibida dentro do pino da loja quando a rede não possui logo oficial. */
export function inicialLoja(m: Pick<Mercado, 'rede' | 'nomeCurto' | 'nome'>): string {
  const base = (m.rede || m.nomeCurto || m.nome || '').trim().replace(PREFIXOS_GENERICOS, '').trim();
  const match = base.match(/[A-Za-zÀ-ÿ0-9]/);
  return (match?.[0] ?? 'L').toUpperCase();
}

const CAMADA_RUIDO_RE = /(^|[-_])(poi|transit|bus|rail|ferry|station|stop|aerodrome|airport)([-_]|$)/i;

/** Identifica camadas de POIs/transporte do mapa-base que poluem visualmente os pinos das lojas. */
export function ehCamadaPoiRuido(layer: { id: string; type?: string; 'source-layer'?: string }): boolean {
  if (layer.type !== 'symbol') return false;
  const sourceLayer = (layer['source-layer'] ?? '').toLowerCase();
  if (sourceLayer === 'poi') return true;
  return CAMADA_RUIDO_RE.test(layer.id);
}

/** Cria o elemento DOM do pino da loja (com ícone/logo oficial em círculo branco quando disponível, fallback para a inicial colorida, e badge de contagem de ofertas). */
export function criarElementoPino({ m, ofertasCount, destaque, selecionado }: PontoMapa): HTMLButtonElement {
  const cor = corPinoLoja(m);
  const inicial = inicialLoja(m);
  const logoRede = logoDaLoja(m);
  const logoSrc = logoPublicoMercado(m) ?? logoRede?.icone ?? logoRede?.logo;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = selecionado ? 'odb-map-pin odb-map-pin--selected' : 'odb-map-pin';
  btn.dataset.lojaId = m.id;
  btn.setAttribute('aria-label', `${m.nomeCurto}, ${ofertasCount} ${ofertasCount === 1 ? 'oferta ativa' : 'ofertas ativas'}`);
  btn.setAttribute('aria-pressed', selecionado ? 'true' : 'false');

  btn.style.display = 'inline-flex';
  btn.style.flexDirection = 'column';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'flex-end';
  btn.style.minWidth = '44px';
  btn.style.minHeight = '44px';
  btn.style.padding = '8px 10px 0';
  btn.style.border = 'none';
  btn.style.background = 'transparent';
  btn.style.cursor = 'pointer';
  btn.style.fontFamily = fonts.body;
  btn.style.touchAction = 'manipulation';
  btn.style.userSelect = 'none';
  btn.style.setProperty('-webkit-user-select', 'none');
  btn.style.setProperty('-webkit-tap-highlight-color', 'transparent');
  btn.style.zIndex = selecionado ? '20' : destaque ? '10' : '2';

  // Wrapper interno (nunca aplicar transform no elemento raiz do Marker, pois o MapLibre sobrescreve transform)
  const wrap = document.createElement('span');
  wrap.style.display = 'inline-flex';
  wrap.style.flexDirection = 'column';
  wrap.style.alignItems = 'center';
  wrap.style.transition = 'transform 160ms ease';
  wrap.style.transformOrigin = 'center bottom';
  wrap.style.transform = selecionado ? 'scale(1.08)' : 'scale(1)';

  if (selecionado) {
    const label = document.createElement('span');
    label.textContent = m.nomeCurto;
    label.style.background = c.navy;
    label.style.color = c.paper;
    label.style.fontSize = '12px';
    label.style.fontWeight = '800';
    label.style.lineHeight = '1.2';
    label.style.padding = '3px 8px';
    label.style.borderRadius = '999px';
    label.style.marginBottom = '4px';
    label.style.border = `2px solid ${c.paper}`;
    label.style.boxShadow = sh.raised;
    label.style.whiteSpace = 'nowrap';
    label.style.maxWidth = '175px';
    label.style.overflow = 'hidden';
    label.style.textOverflow = 'ellipsis';
    wrap.appendChild(label);
  }

  const head = document.createElement('span');
  head.style.position = 'relative';
  head.style.display = 'inline-flex';
  head.style.alignItems = 'center';
  head.style.justifyContent = 'center';
  const tam = selecionado ? 42 : 36;
  head.style.width = `${tam}px`;
  head.style.height = `${tam}px`;
  head.style.borderRadius = '50%';
  head.style.boxSizing = 'border-box';
  head.style.border = `3px solid ${selecionado ? c.tag : c.paper}`;
  head.style.boxShadow = selecionado
    ? `0 0 0 2px ${c.navy}, ${sh.float}`
    : destaque
      ? `0 0 0 2px ${c.verde}, ${sh.raised}`
      : sh.raised;

  if (logoSrc) {
    head.style.background = c.branco;
    head.style.padding = '3px';
    const img = document.createElement('img');
    img.src = logoSrc;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.decoding = 'async';
    img.loading = 'lazy';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'contain';
    img.style.borderRadius = '50%';
    img.style.display = 'block';
    img.style.pointerEvents = 'none';
    head.appendChild(img);
  } else {
    head.style.background = cor;
    head.style.color = c.paper;
    head.style.fontFamily = fonts.title;
    head.style.fontWeight = '800';
    head.style.fontSize = selecionado ? '19px' : '16px';
    head.style.lineHeight = '1';
    head.textContent = inicial;
  }

  const badge = document.createElement('span');
  badge.className = 'odb-map-pin-badge';
  badge.textContent = String(ofertasCount);
  badge.style.position = 'absolute';
  badge.style.top = '-7px';
  badge.style.right = '-11px';
  badge.style.minWidth = '22px';
  badge.style.padding = '1px 5px';
  badge.style.borderRadius = '999px';
  // loja sem ofertas no momento: badge apagado ("0"), para não parecer que há promoção
  badge.style.background = ofertasCount === 0 ? '#E3E7EE' : c.tag;
  badge.style.color = ofertasCount === 0 ? c.cinza : c.navy;
  badge.style.border = `2px solid ${c.paper}`;
  badge.style.fontFamily = fonts.body;
  badge.style.fontSize = '11.5px';
  badge.style.fontWeight = '900';
  badge.style.lineHeight = '1.2';
  badge.style.textAlign = 'center';
  badge.style.boxShadow = '0 2px 4px rgba(13, 42, 92, 0.28)';
  head.appendChild(badge);

  const tail = document.createElement('span');
  tail.setAttribute('aria-hidden', 'true');
  tail.style.width = '0';
  tail.style.height = '0';
  tail.style.borderLeft = '7px solid transparent';
  tail.style.borderRight = '7px solid transparent';
  tail.style.borderTop = `9px solid ${selecionado ? c.tag : c.paper}`;
  tail.style.marginTop = '-2px';
  tail.style.filter = 'drop-shadow(0 2px 2px rgba(13, 42, 92, 0.28))';

  wrap.appendChild(head);
  wrap.appendChild(tail);
  btn.appendChild(wrap);

  return btn;
}
