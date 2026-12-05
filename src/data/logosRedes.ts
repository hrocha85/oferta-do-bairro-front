import type { Mercado } from './types';

export interface LogoRede {
  redeId: string;
  logo: string;
  icone: string;
}

/**
 * Redes que solicitaram remoção do logo.
 * Quando um `redeId` estiver aqui, `logoDaLoja` retorna `null` e a loja aparece apenas pelo nome.
 */
export const REDES_SEM_LOGO = new Set<string>();

/** Mapeamento do campo `rede` (public/dados/lojas.json) para `redeId` em slug. */
const REDE_PARA_SLUG: Record<string, string> = {
  extra: 'extra',
  'mini extra': 'mini-extra',
  'rede krill': 'rede-krill',
  varandas: 'varandas',
  assai: 'assai',
  atacadao: 'atacadao',
  babaloo: 'babaloo',
  colosso: 'colosso',
  'viva la fruta': 'viva-la-fruta',
  'fort atacadista': 'fort-atacadista',
};

/** Overrides por ID de loja (ex.: Empório Varandas tem marca própria distinta do Supermercado Varandas). */
const LOJA_PARA_REDE_ID: Record<string, string> = {
  'emporio-varandas-embare': 'varandas-emporio',
};

/** Variantes que herdam eventual remoção da rede principal. */
const VARIANTE_DE: Record<string, string> = {
  'varandas-emporio': 'varandas',
};

/** Catálogo espelhado de `public/logos/logos.json` (Mini Extra intencionalmente ausente). */
const LOGOS_POR_REDE: Record<string, { arquivo: string; arquivoIcone?: string }> = {
  assai: { arquivo: 'assai.svg', arquivoIcone: 'assai-icone.webp' },
  atacadao: { arquivo: 'atacadao.svg', arquivoIcone: 'atacadao-icone.webp' },
  extra: { arquivo: 'extra.webp' },
  'fort-atacadista': { arquivo: 'fort-atacadista.webp', arquivoIcone: 'fort-atacadista-icone.webp' },
  colosso: { arquivo: 'colosso.webp', arquivoIcone: 'colosso-icone.webp' },
  varandas: { arquivo: 'varandas.webp', arquivoIcone: 'varandas-icone.webp' },
  'varandas-emporio': { arquivo: 'varandas-emporio.webp', arquivoIcone: 'varandas-emporio-icone.webp' },
  'rede-krill': { arquivo: 'rede-krill.webp' },
  babaloo: { arquivo: 'babaloo.webp' },
  'viva-la-fruta': { arquivo: 'viva-la-fruta.webp' },
};

function normalizarRede(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** Resolve o `redeId` em slug de uma loja. */
export function redeIdDaLoja(mercado?: Pick<Mercado, 'id' | 'rede'> | null): string | null {
  if (!mercado) return null;
  if (mercado.id && LOJA_PARA_REDE_ID[mercado.id]) {
    return LOJA_PARA_REDE_ID[mercado.id];
  }
  if (!mercado.rede) return null;
  const chave = normalizarRede(mercado.rede);
  return REDE_PARA_SLUG[chave] ?? null;
}

/**
 * Retorna os caminhos públicos `{ logo, icone }` oficiais da rede da loja, ou `null`
 * quando a rede não possui logo (ex.: Mini Extra) ou está em `REDES_SEM_LOGO`.
 */
export function logoDaLoja(
  mercado?: Pick<Mercado, 'id' | 'rede'> | null,
  redesSemLogo: ReadonlySet<string> = REDES_SEM_LOGO,
): LogoRede | null {
  const redeId = redeIdDaLoja(mercado);
  if (!redeId) return null;
  if (redesSemLogo.has(redeId)) return null;
  const redePai = VARIANTE_DE[redeId];
  if (redePai && redesSemLogo.has(redePai)) return null;

  const entry = LOGOS_POR_REDE[redeId];
  if (!entry) return null;

  const logo = `/logos/${entry.arquivo}`;
  const icone = entry.arquivoIcone ? `/logos/${entry.arquivoIcone}` : logo;
  return { redeId, logo, icone };
}
