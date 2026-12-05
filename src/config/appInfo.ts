/** Metadados do build (injetaos no `vite.config.ts`). */
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0';
export const BUILD_ISO = typeof __BUILD_ISO__ !== 'undefined' ? __BUILD_ISO__ : '';
export const GITHUB_SHA_SHORT = typeof __GITHUB_SHA__ !== 'undefined' ? __GITHUB_SHA__ : 'local';

export function rotuloBuild(): string {
  const data = BUILD_ISO ? new Date(BUILD_ISO).toLocaleDateString('pt-BR') : '';
  const sha = GITHUB_SHA_SHORT && GITHUB_SHA_SHORT !== 'local' ? GITHUB_SHA_SHORT : '';
  return [APP_VERSION, data, sha].filter(Boolean).join(' · ');
}

export const CONTATO_EMAIL = (import.meta.env.VITE_CONTATO_EMAIL ?? 'hrocha85@gmail.com').trim();
export const CONTATO_WHATSAPP = (import.meta.env.VITE_CONTATO_WHATSAPP ?? '').replace(/\D/g, '');