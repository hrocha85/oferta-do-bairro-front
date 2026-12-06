import type { QueryClient } from '@tanstack/react-query';
import { apiCatalogoAtiva } from './api';
import { dadosQueryKeys } from './dadosQueryKeys';
import { buscarMetaDados } from './metaDados';
import type { Catalogo } from './repository';
import { catalogoRepo } from './repository';

export type ResultadoAtualizacao =
  | { ok: true; mensagem: string }
  | { ok: false; mensagem: string };

/** `atualizadoEm` do catálogo atualmente exibido (JSON estático). */
let catalogoSincronizadoEm: string | null = null;

export function getCatalogoSincronizadoEm(): string | null {
  return catalogoSincronizadoEm;
}

export function marcarCatalogoSincronizado(iso: string | null) {
  catalogoSincronizadoEm = iso;
}

function contarOfertasNovas(idsAntes: Set<string>, idsDepois: Set<string>): number {
  let n = 0;
  for (const id of idsDepois) if (!idsAntes.has(id)) n += 1;
  return n;
}

function mensagemNovas(n: number): string {
  if (n === 1) return 'Chegou 1 oferta nova';
  if (n > 1) return `Chegaram ${n} ofertas novas`;
  return 'Ofertas atualizadas';
}

async function refetchCatalogo(queryClient: QueryClient, bust: boolean): Promise<Catalogo> {
  const cat = await catalogoRepo.carregar(bust ? { bust: true } : undefined);
  queryClient.setQueryData(dadosQueryKeys.catalogo, cat);
  return cat;
}

/** Atualização manual (pull-to-refresh ou toque no aviso de novidades). */
export async function atualizarDadosPublicos(
  queryClient: QueryClient,
  idsOfertasAtuais: Set<string>,
  signal?: AbortSignal,
): Promise<ResultadoAtualizacao> {
  const semRede = typeof navigator !== 'undefined' && !navigator.onLine;

  if (apiCatalogoAtiva) {
    try {
      const cat = await refetchCatalogo(queryClient, true);
      const novas = contarOfertasNovas(idsOfertasAtuais, new Set(cat.ofertas.map((o) => o.id)));
      return { ok: true, mensagem: mensagemNovas(novas) };
    } catch {
      return { ok: false, mensagem: 'Sem conexão, mostrando as últimas ofertas salvas' };
    }
  }

  let meta;
  try {
    meta = await buscarMetaDados({ bust: true, signal });
  } catch {
    return { ok: false, mensagem: 'Sem conexão, mostrando as últimas ofertas salvas' };
  }

  if (!meta) {
    return {
      ok: false,
      mensagem: semRede
        ? 'Sem conexão, mostrando as últimas ofertas salvas'
        : 'Sem conexão, mostrando as últimas ofertas salvas',
    };
  }

  queryClient.setQueryData(dadosQueryKeys.meta, meta);

  if (catalogoSincronizadoEm && meta.atualizadoEm === catalogoSincronizadoEm) {
    return { ok: true, mensagem: 'Você já está vendo as ofertas mais recentes' };
  }

  try {
    const cat = await refetchCatalogo(queryClient, true);
    marcarCatalogoSincronizado(meta.atualizadoEm);
    const novas = contarOfertasNovas(idsOfertasAtuais, new Set(cat.ofertas.map((o) => o.id)));
    return { ok: true, mensagem: mensagemNovas(novas) };
  } catch {
    return { ok: false, mensagem: 'Sem conexão, mostrando as últimas ofertas salvas' };
  }
}

/** Checagem silenciosa de meta (foco, reconexão, intervalo). */
export async function checarMetaNovidades(): Promise<boolean> {
  if (apiCatalogoAtiva || (typeof navigator !== 'undefined' && !navigator.onLine)) return false;
  if (!catalogoSincronizadoEm) return false;
  try {
    const meta = await buscarMetaDados({ bust: true });
    if (!meta) return false;
    return meta.atualizadoEm !== catalogoSincronizadoEm;
  } catch {
    return false;
  }
}