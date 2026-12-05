let cache: { atualizadoEm: string } | null = null;

export async function carregarMetaDados(signal?: AbortSignal): Promise<{ atualizadoEm: string } | null> {
  if (cache) return cache;
  try {
    const r = await fetch('/dados/meta.json', { signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { atualizadoEm?: string };
    if (typeof j.atualizadoEm === 'string') {
      cache = { atualizadoEm: j.atualizadoEm };
      return cache;
    }
  } catch {
    /* offline / sem arquivo */
  }
  return null;
}

export function formatarAtualizadoEm(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' });
  } catch {
    return iso;
  }
}