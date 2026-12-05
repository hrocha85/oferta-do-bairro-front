import type { Coords, ItemLista, Mercado, Nivel, Oferta } from './types';

export const CENTRO_SANTOS: Coords = { lat: -23.9608, lng: -46.3336 };

export const brl = (v: number) => 'R$\u00a0' + v.toFixed(2).replace('.', ',');
export const distancia = (m: number) => {
  const metros = Math.max(0, Math.round(m));
  return metros < 1000 ? `${metros} m` : `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
};

/** Distância em metros entre duas coordenadas (fórmula de Haversine). */
export function haversineM(a: Coords, b: Coords): number {
  const R = 6371000;
  const toRad = (g: number) => (g * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

/** Distância em metros até um mercado, usando Haversine quando há coordenadas do usuário e do mercado. */
export function distanciaMercadoM(m: Mercado | undefined, origem: Coords | null): number {
  if (!m) return 9e9;
  if (origem && typeof m.lat === 'number' && typeof m.lng === 'number') {
    return haversineM(origem, { lat: m.lat, lng: m.lng });
  }
  return m.distanciaM;
}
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
