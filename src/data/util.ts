import type { ItemLista, Mercado, Nivel, Oferta } from './types';

export const brl = (v: number) => 'R$\u00a0' + v.toFixed(2).replace('.', ',');
export const distancia = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
export const pontosFmt = (n: number) => n.toLocaleString('pt-BR');
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tokens = (s: string) => norm(s).replace(/[(),.]/g, ' ').split(/\s+/).filter(Boolean);

export function buscaOfertas(ofertas: Oferta[], mercados: Mercado[], q: string) {
  const t = tokens(q);
  if (!t.length) return ofertas;
  return ofertas.filter((o) => {
    const m = mercados.find((x) => x.id === o.mercadoId);
    const alvo = tokens(o.nome + ' ' + (m?.nome ?? ''));
    return t.every((p) => alvo.some((a) => a.startsWith(p)));
  });
}

/** Melhor oferta da região para um item da lista (todas as palavras; senão, a 1ª palavra). */
export function melhorOferta(item: ItemLista, ofertas: Oferta[]) {
  const t = tokens(item.texto);
  if (!t.length) return { melhor: undefined, candidatas: [] as Oferta[] };
  let cand = ofertas.filter((o) => { const a = tokens(o.nome); return t.every((p) => a.includes(p)); });
  if (!cand.length) cand = ofertas.filter((o) => tokens(o.nome).some((a) => a.startsWith(t[0])));
  cand = [...cand].sort((a, b) => a.preco - b.preco);
  return { melhor: cand[0], candidatas: cand };
}

export function nivelAtual(niveis: Nivel[], pontos: number) {
  const i = niveis.findIndex((n) => pontos >= n.min && (n.max === null || pontos <= n.max));
  const idx = i < 0 ? niveis.length - 1 : i;
  const prox = niveis[idx + 1];
  const atual = niveis[idx];
  const progresso = prox ? Math.round(((pontos - atual.min) / (prox.min - atual.min)) * 100) : 100;
  return { idx, atual, prox, progresso, faltam: prox ? prox.min - pontos : 0 };
}
