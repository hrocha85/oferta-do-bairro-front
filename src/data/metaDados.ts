import { fetchDadosJson } from './fetchDadosJson';

export interface MetaDados {
  atualizadoEm: string;
}

export interface OpcoesBuscaMeta {
  bust?: boolean;
  signal?: AbortSignal;
}

export async function buscarMetaDados(opts?: OpcoesBuscaMeta): Promise<MetaDados | null> {
  try {
    const j = await fetchDadosJson<{ atualizadoEm?: string }>('/dados/meta.json', opts);
    if (typeof j.atualizadoEm === 'string') return { atualizadoEm: j.atualizadoEm };
  } catch {
    /* offline / sem arquivo */
  }
  return null;
}

/** @deprecated Use `buscarMetaDados` ou react-query. */
export async function carregarMetaDados(signal?: AbortSignal): Promise<MetaDados | null> {
  return buscarMetaDados({ signal });
}

export function formatarAtualizadoEm(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' });
  } catch {
    return iso;
  }
}