import type { Oferta } from './types';
import { ofertaDesatualizada } from './ofertasCatalogo';

export type OrdemOfertas = 'preco' | 'recentes' | 'distancia';

/** 0 = vigente, 1 = desatualizada (sempre depois). */
export function grupoCatalogoOferta(o: Pick<Oferta, 'validadeInicio' | 'validadeFim' | 'emRevisao'>): number {
  return ofertaDesatualizada(o) ? 1 : 0;
}

const cacheRecencia = new WeakMap<object, number>();

export function recenciaOferta(o: Pick<Oferta, 'coletadoEm' | 'validadeFim'>): number {
  const c = cacheRecencia.get(o);
  if (c !== undefined) return c;
  const v = calcularRecencia(o);
  cacheRecencia.set(o, v);
  return v;
}

function calcularRecencia(o: Pick<Oferta, 'coletadoEm' | 'validadeFim'>): number {
  if (o.coletadoEm) {
    const t = Date.parse(o.coletadoEm);
    if (!Number.isNaN(t)) return t;
  }
  if (o.validadeFim) {
    const t = Date.parse(`${o.validadeFim}T23:59:59-03:00`);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

export function compararOfertasCatalogo(
  a: Oferta,
  b: Oferta,
  ordem: OrdemOfertas,
  dist: (mercadoId: string) => number,
): number {
  const g = grupoCatalogoOferta(a) - grupoCatalogoOferta(b);
  if (g) return g;
  const rec = recenciaOferta(b) - recenciaOferta(a);
  if (ordem === 'recentes') return rec;
  if (ordem === 'distancia') {
    const d = dist(a.mercadoId) - dist(b.mercadoId);
    if (d) return d;
    if (rec) return rec;
    return a.preco - b.preco || b.confirmacoes - a.confirmacoes;
  }
  const p = a.preco - b.preco;
  if (p) return p;
  if (rec) return rec;
  return b.confirmacoes - a.confirmacoes;
}
