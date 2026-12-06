/**
 * Verificação de loja e logo — persiste via API quando `VITE_API_URL` está definida;
 * offline: estado em `EstadoUsuario.solicitacoesVerificacao` + `mercadosPatch`.
 *
 * **Admin / backend (futuro):** revisar fila `solicitacoesVerificacao` (status `em_analise`),
 * chamar `aplicarVerificacaoAprovada` no servidor e expor `verificada` + `logoUrl` no catálogo
 * (ex.: `public/dados/lojas.json` ou GET `/api/mercados/:id`).
 */
import { API_URL, apiFormulariosAtiva } from './api';
import type { Mercado, MercadoPatch, SolicitacaoVerificacaoLoja } from './types';
import { headerSessao, lerSessao } from './contaApi';

const MAX_BYTES = 2 * 1024 * 1024;
const TIPOS_OK = ['image/png', 'image/jpeg', 'image/webp'];

/** Redimensiona logo no cliente (~256 px no lado maior). */
export async function reduzirLogoLoja(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('A imagem deve ter no máximo 2 MB.');
  if (!TIPOS_OK.includes(file.type)) throw new Error('Use PNG, JPG ou WebP.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => err(new Error('Não foi possível ler a imagem.'));
      i.src = url;
    });
    const k = Math.min(1, 256 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    const ctx = cv.getContext('2d');
    if (!ctx) throw new Error('Falha ao processar a imagem.');
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    return cv.toDataURL(mime, mime === 'image/jpeg' ? 0.85 : undefined);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function mesclarMercado(m: Mercado, patch?: MercadoPatch): Mercado {
  if (!patch) return m;
  return {
    ...m,
    verificada: patch.verificada ?? m.verificada,
    logoUrl: patch.logoUrl ?? m.logoUrl,
  };
}

export function logoPublicoMercado(m: Mercado): string | undefined {
  return m.verificada && m.logoUrl ? m.logoUrl : undefined;
}

/** Hook para painel admin: aprovar e gravar no catálogo. */
export function aplicarVerificacaoAprovada(
  mercadoId: string,
  logoUrl: string,
  patchAtual: Record<string, MercadoPatch>,
): Record<string, MercadoPatch> {
  return {
    ...patchAtual,
    [mercadoId]: { verificada: true, logoUrl },
  };
}

export async function enviarSolicitacaoVerificacaoApi(
  mercadoId: string,
  logoDataUrl: string,
  signal?: AbortSignal,
): Promise<void> {
  // logado na API, a sincronização da conta já envia a solicitação (com a foto) — evita mandar duas vezes
  if (!apiFormulariosAtiva || lerSessao()) return;
  const r = await fetch(`${API_URL}/api/mercados/${encodeURIComponent(mercadoId)}/verificacao`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headerSessao() },
    body: JSON.stringify({ logoUrl: logoDataUrl }),
    signal,
  });
  if (!r.ok) throw new Error(`API ${r.status} ao solicitar verificação`);
}

export function novaSolicitacaoLocal(
  mercadoId: string,
  solicitanteId: string,
  logoUrlPendente: string,
): SolicitacaoVerificacaoLoja {
  return {
    id: 'sv-' + Date.now().toString(36),
    mercadoId,
    solicitanteId,
    logoUrlPendente,
    status: 'em_analise',
    criadaEm: new Date().toISOString(),
  };
}