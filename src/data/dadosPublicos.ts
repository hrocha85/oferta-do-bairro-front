import { arteLojaPorId } from './arteLoja';
import { abertoAgoraFromHorario } from './horarioLoja';
import { expandirOfertas, type LojaJson, type OfertaCompactaJson } from './ofertasCatalogo';
import type { Mercado, Oferta } from './types';
import { CENTRO_SANTOS, haversineM } from './util';

const BASE = '/dados';

let cache: Promise<{ mercados: Mercado[]; ofertas: Oferta[] }> | null = null;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: 'default' });
  if (!res.ok) throw new Error(`Falha ao carregar ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

export function mapLoja(row: LojaJson): Mercado {
  const lat = typeof row.lat === 'number' ? row.lat : undefined;
  const lng = typeof row.lng === 'number' ? row.lng : undefined;
  const distanciaM =
    lat != null && lng != null
      ? haversineM(CENTRO_SANTOS, { lat, lng })
      : 9_999_000;
  const arte = arteLojaPorId(row.id);
  const horarioTxt = row.horario?.trim() || 'Horário não informado';

  return {
    id: row.id,
    nome: row.nome,
    nomeCurto: row.nomeCurto,
    distanciaM,
    lat,
    lng,
    endereco: row.endereco,
    cidadeIbge: row.cidadeIbge,
    abertoAgora: abertoAgoraFromHorario(row.horario),
    horario: horarioTxt,
    arte,
    arteSemPlaca: arte,
    contato: row.contato ?? {},
    ficticio: row.ficticio === true,
  };
}

/** Carrega lojas e ofertas dos JSON estáticos em public/dados (com cache em memória). */
export async function carregarDadosPublicos(): Promise<{ mercados: Mercado[]; ofertas: Oferta[] }> {
  if (!cache) {
    cache = (async () => {
      const [lojas, compactas] = await Promise.all([
        fetchJson<LojaJson[]>(`${BASE}/lojas.json`),
        fetchJson<OfertaCompactaJson[]>(`${BASE}/ofertas.json`),
      ]);
      const mercados = lojas
        .filter((l) => l.ficticio !== true)
        .map(mapLoja);
      const ofertas = expandirOfertas(compactas);
      return { mercados, ofertas };
    })();
  }
  return cache;
}

/** Permite forçar novo fetch (ex.: após atualização do SW). */
export function invalidarCacheDadosPublicos() {
  cache = null;
}