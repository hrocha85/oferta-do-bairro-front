import { arteLojaPorId } from './arteLoja';
import { fetchDadosJson } from './fetchDadosJson';
import { abertoAgoraFromHorario } from './horarioLoja';
import type {
  ImagemProdutoExterna,
  ManifestIaImagens,
  TiposIlustracaoCatalogo,
} from './imagemOferta';
import { expandirOfertas, type LojaJson, type OfertaCompactaJson } from './ofertasCatalogo';
import type { Mercado, Oferta } from './types';
import { CENTRO_SANTOS, haversineM } from './util';

const BASE = '/dados';

interface ImagensJson {
  imagens?: Record<string, ImagemProdutoExterna>;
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
    ficticio: false,
    rede: row.rede,
  };
}

export interface OpcoesBuscaDadosPublicos {
  bust?: boolean;
  signal?: AbortSignal;
}

export interface DadosPublicosCarregados {
  mercados: Mercado[];
  ofertas: Oferta[];
  imagensProduto: Record<string, ImagemProdutoExterna>;
  tiposIlustracao: TiposIlustracaoCatalogo;
  manifestIa: ManifestIaImagens;
}

/** Carrega lojas, ofertas e imagens dos JSON em `public/dados`. */
export async function buscarDadosPublicos(
  opts?: OpcoesBuscaDadosPublicos,
): Promise<DadosPublicosCarregados> {
  const [lojas, compactas, imagensRaw, tiposRaw, manifestRaw] = await Promise.all([
    fetchDadosJson<LojaJson[]>(`${BASE}/lojas.json`, opts),
    fetchDadosJson<OfertaCompactaJson[]>(`${BASE}/ofertas.json`, opts),
    fetchDadosJson<ImagensJson>(`${BASE}/imagens.json`, opts).catch(() => ({ imagens: {} })),
    fetchDadosJson<TiposIlustracaoCatalogo>(`${BASE}/tipos-ilustracao.json`, opts).catch(() => ({
      porChave: {},
      tipos: {},
    })),
    fetchDadosJson<ManifestIaImagens>('/img/ia/manifest.json', opts).catch(() => ({
      version: 1,
      slugs: [],
    })),
  ]);
  const mercados = lojas.map(mapLoja);
  const ofertas = expandirOfertas(compactas);
  const imagensProduto = imagensRaw.imagens ?? {};
  return {
    mercados,
    ofertas,
    imagensProduto,
    tiposIlustracao: tiposRaw,
    manifestIa: manifestRaw,
  };
}

/** Compatível com chamadas antigas; preferir react-query (`buscarDadosPublicos`). */
export async function carregarDadosPublicos(): Promise<DadosPublicosCarregados> {
  return buscarDadosPublicos();
}

/** @deprecated Cache em memória removido; use `queryClient.invalidateQueries`. */
export function invalidarCacheDadosPublicos() {
  /* mantido para imports legados — no-op */
}