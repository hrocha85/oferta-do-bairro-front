import { arteLojaPorId } from './arteLoja';
import { fetchDadosJson } from './fetchDadosJson';
import { abertoAgoraFromHorario } from './horarioLoja';
import { expandirOfertas, type LojaJson, type OfertaCompactaJson } from './ofertasCatalogo';
import type { Mercado, Oferta } from './types';
import { CENTRO_SANTOS, haversineM } from './util';

const BASE = '/dados';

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
    ficticio: false,
  };
}

export interface OpcoesBuscaDadosPublicos {
  bust?: boolean;
  signal?: AbortSignal;
}

/** Carrega lojas e ofertas dos JSON em `public/dados`. */
export async function buscarDadosPublicos(
  opts?: OpcoesBuscaDadosPublicos,
): Promise<{ mercados: Mercado[]; ofertas: Oferta[] }> {
  const [lojas, compactas] = await Promise.all([
    fetchDadosJson<LojaJson[]>(`${BASE}/lojas.json`, opts),
    fetchDadosJson<OfertaCompactaJson[]>(`${BASE}/ofertas.json`, opts),
  ]);
  const mercados = lojas.map(mapLoja);
  const ofertas = expandirOfertas(compactas);
  return { mercados, ofertas };
}

/** Compatível com chamadas antigas; preferir react-query (`buscarDadosPublicos`). */
export async function carregarDadosPublicos(): Promise<{ mercados: Mercado[]; ofertas: Oferta[] }> {
  return buscarDadosPublicos();
}

/** @deprecated Cache em memória removido; use `queryClient.invalidateQueries`. */
export function invalidarCacheDadosPublicos() {
  /* mantido para imports legados — no-op */
}