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
    };
  } catch {
    return STATIC_FLAGS;
  }
}
