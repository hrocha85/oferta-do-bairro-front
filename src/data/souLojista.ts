import { API_URL, apiFormulariosAtiva } from './api';
import { APP_VERSION, BUILD_ISO, CONTATO_EMAIL, GITHUB_SHA_SHORT } from '../config/appInfo';
import { IBGE_PADRAO } from '../config/featureFlags';
import { headerSessao } from './contaApi';

/** Cidades aceitas no lançamento (Santos e São Vicente). */
export type CidadeSouLojistaIbge = '3548500' | '3551009';

export const CIDADES_SO_LOJISTA: { ibge: CidadeSouLojistaIbge; label: string }[] = [
  { ibge: '3548500', label: 'Santos' },
  { ibge: '3551009', label: 'São Vicente' },
];

const IBGE_ATIVOS = new Set<string>(CIDADES_SO_LOJISTA.map((c) => c.ibge));

/** Resumo da consulta pública na BrasilAPI (CNPJ). */
export interface DadosBrasilApiCnpj {
  cnpj: string;
  razao_social: string;
  nome_fantasia?: string;
  descricao_situacao_cadastral?: string;
  situacao_cadastral?: number;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  codigo_municipio_ibge?: number;
}

export interface PedidoSouLojista {
  nomeLoja: string;
  cnpj: string;
  nomeResponsavel: string;
  telefone: string;
  email: string;
  cidadeIbge: CidadeSouLojistaIbge;
  endereco: string;
  mensagem?: string;
  brasilApi?: DadosBrasilApiCnpj | null;
}

export function somenteDigitosCnpj(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, 14);
}

export function formatarCnpj(valor: string): string {
  const d = somenteDigitosCnpj(valor);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function digitoCnpj(base: string, pesos: number[]): number {
  let soma = 0;
  for (let i = 0; i < pesos.length; i++) soma += Number(base[i]) * pesos[i];
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** Valida dígitos verificadores do CNPJ (14 números). */
export function cnpjDigitosValidos(cnpj: string): boolean {
  const d = somenteDigitosCnpj(cnpj);
  if (d.length !== 14) return false;
  if (/^(\d)\1+$/.test(d)) return false;
  const base = d.slice(0, 12);
  const d1 = digitoCnpj(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoCnpj(base + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d === base + String(d1) + String(d2);
}

export function cnpjAtivoNaReceita(dados: DadosBrasilApiCnpj): boolean {
  if (dados.situacao_cadastral === 2) return true;
  const sit = (dados.descricao_situacao_cadastral ?? '').trim().toUpperCase();
  return sit === 'ATIVA';
}

export function municipioIbgeBrasilApi(dados: DadosBrasilApiCnpj): string | null {
  if (dados.codigo_municipio_ibge != null) return String(dados.codigo_municipio_ibge);
  return null;
}

export function municipioPermitido(dados: DadosBrasilApiCnpj): boolean {
  const ibge = municipioIbgeBrasilApi(dados);
  if (ibge) return IBGE_ATIVOS.has(ibge);
  const mun = (dados.municipio ?? '').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  if (mun.includes('SAO VICENTE')) return true;
  if (mun === 'SANTOS') return true;
  return false;
}

export function enderecoLinhaBrasilApi(dados: DadosBrasilApiCnpj): string {
  const partes = [
    [dados.logradouro, dados.numero].filter(Boolean).join(', '),
    dados.complemento,
    dados.bairro,
    [dados.municipio, dados.uf].filter(Boolean).join(' - '),
    dados.cep ? `CEP ${dados.cep}` : null,
  ].filter((x) => x && String(x).trim());
  return partes.join(' · ');
}

export function cidadeIbgePorMunicipioNome(nome: string): CidadeSouLojistaIbge | null {
  const n = nome.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  if (n.includes('SAO VICENTE')) return '3551009';
  if (n === 'SANTOS') return '3548500';
  return null;
}

export async function consultarCnpjBrasilApi(cnpj: string, signal?: AbortSignal): Promise<DadosBrasilApiCnpj> {
  const digits = somenteDigitosCnpj(cnpj);
  const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, { signal });
  if (!r.ok) throw new Error(`BrasilAPI ${r.status}`);
  const json = (await r.json()) as Record<string, unknown>;
  return {
    cnpj: String(json.cnpj ?? digits),
    razao_social: String(json.razao_social ?? ''),
    nome_fantasia: typeof json.nome_fantasia === 'string' ? json.nome_fantasia : undefined,
    descricao_situacao_cadastral:
      typeof json.descricao_situacao_cadastral === 'string' ? json.descricao_situacao_cadastral : undefined,
    situacao_cadastral: typeof json.situacao_cadastral === 'number' ? json.situacao_cadastral : undefined,
    logradouro: typeof json.logradouro === 'string' ? json.logradouro : undefined,
    numero: typeof json.numero === 'string' ? json.numero : undefined,
    complemento: typeof json.complemento === 'string' ? json.complemento : undefined,
    bairro: typeof json.bairro === 'string' ? json.bairro : undefined,
    municipio: typeof json.municipio === 'string' ? json.municipio : undefined,
    uf: typeof json.uf === 'string' ? json.uf : undefined,
    cep: typeof json.cep === 'string' ? json.cep : undefined,
    codigo_municipio_ibge:
      typeof json.codigo_municipio_ibge === 'number' ? json.codigo_municipio_ibge : undefined,
  };
}

function infoDispositivo(): string {
  return [
    `Versão do app: ${APP_VERSION}`,
    `Build: ${BUILD_ISO || '—'}`,
    `Commit: ${GITHUB_SHA_SHORT}`,
    `URL: ${typeof window !== 'undefined' ? window.location.href : '—'}`,
    `User-Agent: ${typeof navigator !== 'undefined' ? navigator.userAgent : '—'}`,
  ].join('\n');
}

function rotuloCidade(ibge: string): string {
  return CIDADES_SO_LOJISTA.find((c) => c.ibge === ibge)?.label ?? ibge;
}

export function corpoEmailSouLojista(p: PedidoSouLojista): string {
  const b = p.brasilApi;
  const blocoBrasil = b
    ? [
        '--- Receita Federal (BrasilAPI) ---',
        `Razão social: ${b.razao_social}`,
        b.nome_fantasia ? `Nome fantasia: ${b.nome_fantasia}` : null,
        b.descricao_situacao_cadastral ? `Situação: ${b.descricao_situacao_cadastral}` : null,
        b.municipio ? `Município (RF): ${b.municipio}${b.uf ? `/${b.uf}` : ''}` : null,
        b.codigo_municipio_ibge != null ? `IBGE (RF): ${b.codigo_municipio_ibge}` : null,
        enderecoLinhaBrasilApi(b) ? `Endereço (RF): ${enderecoLinhaBrasilApi(b)}` : null,
      ].filter((x): x is string => Boolean(x))
    : ['--- Receita Federal (BrasilAPI) ---', '(Consulta não realizada ou indisponível no envio)'];

  return [
    'Pedido de interesse — Sou lojista',
    '',
    `Loja (informado): ${p.nomeLoja.trim()}`,
    `CNPJ: ${formatarCnpj(p.cnpj)}`,
    `Responsável: ${p.nomeResponsavel.trim()}`,
    `WhatsApp/telefone: ${p.telefone.trim()}`,
    `E-mail: ${p.email.trim()}`,
    `Cidade: ${rotuloCidade(p.cidadeIbge)}`,
    `Endereço: ${p.endereco.trim()}`,
    p.mensagem?.trim() ? `Mensagem:\n${p.mensagem.trim()}` : null,
    '',
    ...blocoBrasil,
    '',
    '--- App ---',
    infoDispositivo(),
  ]
    .filter((x): x is string => Boolean(x))
    .join('\n');
}

export function assuntoEmailSouLojista(nomeLoja: string): string {
  return `Sou lojista: ${nomeLoja.trim()}`;
}

export function mailtoSouLojista(email: string, p: PedidoSouLojista): string {
  const assunto = encodeURIComponent(assuntoEmailSouLojista(p.nomeLoja));
  const corpo = encodeURIComponent(corpoEmailSouLojista(p));
  return `mailto:${email}?subject=${assunto}&body=${corpo}`;
}

/** Envio futuro via API; hoje só usado quando `apiFormulariosAtiva`. */
export async function enviarSouLojistaApi(p: PedidoSouLojista, signal?: AbortSignal): Promise<void> {
  if (!apiFormulariosAtiva) return;
  const r = await fetch(`${API_URL}/api/sou-lojista`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headerSessao() },
    body: JSON.stringify({ ...p, cnpj: somenteDigitosCnpj(p.cnpj), dispositivo: infoDispositivo() }),
    signal,
  });
  if (!r.ok) throw new Error(`API ${r.status} ao enviar pedido lojista`);
}

export const EMAIL_DESTINO_SO_LOJISTA = CONTATO_EMAIL;

/** Validação mínima antes do envio (UI pode refinar mensagens). */
export function pedidoSouLojistaValido(p: PedidoSouLojista): boolean {
  if (p.nomeLoja.trim().length < 2) return false;
  if (!cnpjDigitosValidos(p.cnpj)) return false;
  if (p.nomeResponsavel.trim().length < 2) return false;
  if (p.telefone.replace(/\D/g, '').length < 10) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) return false;
  if (!CIDADES_SO_LOJISTA.some((c) => c.ibge === p.cidadeIbge)) return false;
  if (p.endereco.trim().length < 5) return false;
  return true;
}

export const IBGE_PADRAO_SO_LOJISTA = IBGE_PADRAO as CidadeSouLojistaIbge;