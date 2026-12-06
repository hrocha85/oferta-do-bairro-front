import { fetchDadosJson } from './fetchDadosJson';
import { formatarHoraSP, isoInstantParaDiaSP, isoParaDdMm } from './tempoSP';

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
/** Rótulo curto para a Home, no fuso de São Paulo: "Atualizado hoje às 07:02". */
export function rotuloAtualizadoEm(iso: string, agora = new Date()): string {
  const dia = isoInstantParaDiaSP(iso);
  const hora = formatarHoraSP(iso);
  if (!dia) return 'Atualizado recentemente';
  const agoraIso = agora.toISOString();
  const hoje = isoInstantParaDiaSP(agoraIso) ?? isoInstantParaDiaSP(new Date().toISOString());
  const horaTxt = hora ?? '';
  const suffix = horaTxt ? ` às ${horaTxt}` : '';
  if (hoje && dia === hoje) return `Atualizado hoje${suffix}`.trim();
  if (hoje) {
    const [y, m, d] = hoje.split('-').map(Number);
    const ontem = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
    if (dia === ontem) return `Atualizado ontem${suffix}`.trim();
  }
  return `Atualizado em ${isoParaDdMm(dia)}${suffix}`.trim();
}
