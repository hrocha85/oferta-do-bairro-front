import { STATIC_FLAGS, type FeatureFlags } from './featureFlags';

/**
 * Carrega as flags da API (VITE_FLAGS_URL, ex.: https://api.../flags).
 * Sem URL, ou em qualquer erro, usa o arquivo estático como fallback.
 */
export async function loadFeatureFlags(): Promise<FeatureFlags> {
  const url = import.meta.env.VITE_FLAGS_URL as string | undefined;
  if (!url) return STATIC_FLAGS;
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) return STATIC_FLAGS;
    const j = (await r.json()) as Partial<FeatureFlags>;
    return {
      locations: Array.isArray(j.locations) ? j.locations : STATIC_FLAGS.locations,
      permissions: { ...STATIC_FLAGS.permissions, ...(j.permissions ?? {}) },
      postagemAnonima: typeof j.postagemAnonima === 'boolean' ? j.postagemAnonima : STATIC_FLAGS.postagemAnonima,
      seguirColaboradores: typeof j.seguirColaboradores === 'boolean' ? j.seguirColaboradores : STATIC_FLAGS.seguirColaboradores,
      seloVerificado: typeof j.seloVerificado === 'boolean' ? j.seloVerificado : STATIC_FLAGS.seloVerificado,
      ofertasParaColaborador:
        typeof j.ofertasParaColaborador === 'number' && j.ofertasParaColaborador > 0
          ? j.ofertasParaColaborador
          : STATIC_FLAGS.ofertasParaColaborador,
    };
  } catch {
    return STATIC_FLAGS;
  }
}
