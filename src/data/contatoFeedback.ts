import { API_URL, apiFormulariosAtiva } from './api';
import { APP_VERSION, BUILD_ISO, GITHUB_SHA_SHORT } from '../config/appInfo';
import { headerSessao } from './contaApi';

export type TipoContato =
  | 'duvida'
  | 'sugestao'
  | 'problema'
  | 'preco_errado'
  | 'sou_loja';

export const ROTULO_TIPO_CONTATO: Record<TipoContato, string> = {
  duvida: 'Dúvida',
  sugestao: 'Sugestão',
  problema: 'Problema no app',
  preco_errado: 'Preço errado',
  sou_loja: 'Sou uma loja',
};

export interface PayloadContato {
  tipo: TipoContato;
  assunto?: string;
  mensagem: string;
  nota?: number;
  nome?: string;
  email?: string;
  telefone?: string;
}

function infoDispositivo(): string {
  const linhas = [
    `Versão do app: ${APP_VERSION}`,
    `Build: ${BUILD_ISO || '—'}`,
    `Commit: ${GITHUB_SHA_SHORT}`,
    `URL: ${typeof window !== 'undefined' ? window.location.href : '—'}`,
    `User-Agent: ${typeof navigator !== 'undefined' ? navigator.userAgent : '—'}`,
    `Idioma: ${typeof navigator !== 'undefined' ? navigator.language : '—'}`,
  ];
  return linhas.join('\n');
}

export function assuntoEmailContato(p: Pick<PayloadContato, 'tipo' | 'assunto'>): string {
  const extra = p.assunto?.trim();
  return extra
    ? `[Oferta do Bairro] ${extra}`
    : `[Oferta do Bairro] ${ROTULO_TIPO_CONTATO[p.tipo]}`;
}

export function corpoEmailContato(p: PayloadContato): string {
  const tipo = ROTULO_TIPO_CONTATO[p.tipo];
  const partes = [
    `Tipo: ${tipo}`,
    p.assunto?.trim() ? `Assunto: ${p.assunto.trim()}` : null,
    '',
    p.mensagem.trim(),
    '',
    '--- Contato ---',
    p.nome ? `Nome: ${p.nome}` : null,
    p.email ? `E-mail: ${p.email}` : null,
    p.telefone ? `Telefone: ${p.telefone}` : null,
    typeof p.nota === 'number' ? `Nota (feedback): ${p.nota}/5` : null,
    '',
    '--- App ---',
    infoDispositivo(),
  ].filter((x): x is string => Boolean(x));
  return partes.join('\n');
}

export async function enviarContatoApi(p: PayloadContato, signal?: AbortSignal): Promise<void> {
  if (!apiFormulariosAtiva) return;
  const r = await fetch(`${API_URL}/api/contato`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headerSessao() },
    body: JSON.stringify({ ...p, dispositivo: infoDispositivo() }),
    signal,
  });
  if (!r.ok) throw new Error(`API ${r.status} ao enviar contato`);
}

export function mailtoContato(email: string, p: PayloadContato): string {
  const assunto = encodeURIComponent(assuntoEmailContato(p));
  const corpo = encodeURIComponent(corpoEmailContato(p));
  return `mailto:${email}?subject=${assunto}&body=${corpo}`;
}

export function linkWhatsAppContato(numeroDigits: string, p: PayloadContato): string {
  const texto = encodeURIComponent(
    `*${assuntoEmailContato(p)}*\n\n${p.mensagem.trim()}\n\n_${infoDispositivo()}_`,
  );
  return `https://wa.me/${numeroDigits}?text=${texto}`;
}