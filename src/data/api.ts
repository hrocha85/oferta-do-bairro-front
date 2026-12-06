/**
 * Cliente da API (`oferta-do-bairro-back`). Só é usado quando `VITE_API_URL` está definida;
 * sem ela o catálogo vem dos JSON em `/public/dados`.
 */
import type { Catalogo } from './repository';
import type { Categoria } from './types';

export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');
export const apiAtiva = API_URL !== '';
/**
 * O catálogo/busca/mapa só vêm da API com `VITE_API_CATALOGO=1`. Sem isso as ofertas continuam vindo de
 * `/public/dados` (o `/api/catalogo` ainda só tem dados de demonstração) e a API é usada só para escrita (joinhas).
 */
export const apiCatalogoAtiva = apiAtiva && import.meta.env.VITE_API_CATALOGO === '1';
/** Sou lojista, Fale conosco e verificação de loja só vão pela API com `VITE_API_FORMULARIOS=1` (endpoints ainda não existem no back). */
export const apiFormulariosAtiva = apiAtiva && import.meta.env.VITE_API_FORMULARIOS === '1';

type Params = Record<string, string | number | boolean | undefined | null>;

async function get<T>(caminho: string, params: Params = {}, signal?: AbortSignal): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const url = `${API_URL}${caminho}${qs.size ? `?${qs}` : ''}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`API ${r.status} em ${caminho}`);
  return r.json() as Promise<T>;
}

export const carregarCatalogoApi = (signal?: AbortSignal) => get<Catalogo>('/api/catalogo', {}, signal);

export interface FiltroOfertasApi { q?: string; categoria?: Categoria | null; ordenar?: string }

/** Ids das ofertas do catálogo que casam com a busca (a tela usa os objetos que já tem em memória). */
export async function idsOfertasApi(f: FiltroOfertasApi, signal?: AbortSignal): Promise<Set<string>> {
  const r = await get<{ itens: { id: string }[] }>('/api/ofertas', { q: f.q?.trim(), categoria: f.categoria, ordenar: f.ordenar, limit: 100 }, signal);
  return new Set(r.itens.map((o) => o.id));
}

export interface FiltroMercadosApi { q?: string; categoria?: Categoria | null; ateM?: number; abertoAgora?: boolean }

/** Quantas ofertas cada mercado tem dentro do filtro (mercados sem oferta também vêm, com 0). */
export async function contagemMercadosApi(f: FiltroMercadosApi, signal?: AbortSignal): Promise<Map<string, number>> {
  const r = await get<{ itens: { mercado: { id: string }; totalOfertas: number }[] }>(
    '/api/mercados',
    { q: f.q?.trim(), categoria: f.categoria, ateM: f.ateM, abertoAgora: f.abertoAgora || undefined, comOfertas: false },
    signal,
  );
  return new Map(r.itens.map((i) => [i.mercado.id, i.totalOfertas]));
}
