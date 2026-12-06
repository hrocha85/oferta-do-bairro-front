/**
 * Conta na API (`oferta-do-bairro-back`): login Google validado no servidor e sincronização dos dados do usuário.
 * Só age com `VITE_API_URL`; sem ela (ou sem login, ou offline) tudo continua só no localStorage.
 */
import type { AuthUser } from '../auth/AuthContext';
import type { UserLevel } from '../config/featureFlags';
import { API_URL, apiAtiva } from './api';
import type { Atividade, Comentario, EstadoUsuario, ItemLista, Mercado, Oferta, ReporteOferta, SolicitacaoVerificacaoLoja } from './types';

const CHAVE_SESSAO = 'oferta-do-bairro:sessao:v1';
const CHAVE_SINCRONIZADO = 'oferta-do-bairro:sincronizado:';
export const EVENTO_SESSAO = 'odb:sessao';

export interface SessaoApi { token: string; expiraEm: string; usuarioId: string }

export interface UsuarioApi {
  id: string; email: string; nome: string | null; foto: string | null; nivel: string; pontos: number;
  /** e-mail comprovado (Google ou link do e-mail); ausente em servidor antigo */
  emailVerificado?: boolean;
  temSenha?: boolean;
}

export interface PostagemApi {
  id: string; clienteId: string; mercadoId: string | null; nome: string; preco: number; precoDe: number | null; categoria: string;
  unidade: string | null; marca: string | null; validadeFim: string | null; fotoId: string | null; anonima: boolean; status: string;
}

export interface EstadoRemoto {
  usuario: UsuarioApi;
  lista: { id: string; texto: string; feito: boolean; quantidade?: number | null }[];
  favoritos: string[];
  ofertasSeguidas: string[];
  ofertasOcultas: string[];
  mercadosSeguidos: string[];
  colaboradoresSeguidos: string[];
  preferencias: Record<string, unknown>;
  atividades: { id: string; tipo: Atividade['tipo']; titulo: string; detalhe: string; pontos: number; pendente: boolean; quando: string }[];
  reportes: Record<string, { motivo: ReporteOferta['motivo']; texto?: string | null; precoVisto?: string | null }>;
  comentarios: { id: string; ofertaId: string; texto: string; quando?: string }[];
  postagens?: PostagemApi[];
}

// ---------- sessão

const armazenamento = (): Storage | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage);

export function lerSessao(storage = armazenamento()): SessaoApi | null {
  try {
    const s = JSON.parse(storage?.getItem(CHAVE_SESSAO) ?? 'null') as SessaoApi | null;
    if (!s?.token || !s.usuarioId) return null;
    if (Date.parse(s.expiraEm) <= Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}

function avisarSessao() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_SESSAO));
}

export function salvarSessao(s: SessaoApi, storage = armazenamento()) {
  try { storage?.setItem(CHAVE_SESSAO, JSON.stringify(s)); } catch { /* sem storage: a sessão vale só nesta aba */ }
  avisarSessao();
}

export function limparSessao(storage = armazenamento()) {
  try { storage?.removeItem(CHAVE_SESSAO); } catch { /* ignora */ }
  avisarSessao();
}

/** Header de autorização quando há sessão (para ligar joinhas e formulários à conta). */
export function headerSessao(): Record<string, string> {
  const s = lerSessao();
  return s ? { authorization: `Bearer ${s.token}` } : {};
}

export const jaSincronizou = (usuarioId: string, storage = armazenamento()) => storage?.getItem(CHAVE_SINCRONIZADO + usuarioId) === '1';
export const marcarSincronizado = (usuarioId: string, storage = armazenamento()) => {
  try { storage?.setItem(CHAVE_SINCRONIZADO + usuarioId, '1'); } catch { /* ignora */ }
};

/** Nível do servidor para o nível do app. */
export function nivelDoServidor(nivel: string): UserLevel {
  return nivel === 'admin' || nivel === 'moderador' || nivel === 'colaborador' ? nivel : 'cadastrado';
}

// ---------- chamadas

export class SessaoExpirada extends Error {}

export async function chamarApi<T>(metodo: string, caminho: string, corpo?: unknown, signal?: AbortSignal): Promise<T> {
  const s = lerSessao();
  if (!s) throw new SessaoExpirada('sem sessão');
  const r = await fetch(`${API_URL}${caminho}`, {
    method: metodo,
    headers: { authorization: `Bearer ${s.token}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal,
  });
  if (r.status === 401) {
    limparSessao();
    throw new SessaoExpirada('sessão expirada');
  }
  if (!r.ok) throw new Error(`API ${r.status} em ${metodo} ${caminho}`);
  return r.json() as Promise<T>;
}

/**
 * Manda o ID token do Google (o `credential` do botão) para o servidor validar e guarda a sessão.
 * Devolve `null` sem API ou se falhar (o login local continua valendo; só não sincroniza).
 */
export async function entrarComGoogleApi(credential: string): Promise<UsuarioApi | null> {
  if (!apiAtiva || !credential) return null;
  try {
    const r = await fetch(`${API_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { token: string; expiraEm: string; usuario: UsuarioApi };
    salvarSessao({ token: j.token, expiraEm: j.expiraEm, usuarioId: j.usuario.id });
    return j.usuario;
  } catch {
    return null;
  }
}

// ---------- login com e-mail e senha

/** Erro devolvido pela API de conta, com a mensagem em português pronta para mostrar. */
export class ErroConta extends Error {
  readonly status: number;
  readonly codigo: string;
  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

const MSG_REDE = 'Não consegui falar com o servidor. Confira sua internet e tente de novo.';

/** Chamada sem sessão (cadastro, entrar, esqueci/redefinir senha, confirmar e-mail). Lança `ErroConta`. */
async function chamarPublica<T>(metodo: 'GET' | 'POST', caminho: string, corpo?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (!apiAtiva) throw new ErroConta(0, 'SEM_API', 'O login por e-mail não está disponível agora.');
  let r: Response;
  try {
    r = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: { ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroConta(0, 'REDE', MSG_REDE);
  }
  let j: { erro?: string; codigo?: string; detalhes?: { campo?: string; mensagem?: string }[] } | null = null;
  try { j = await r.json(); } catch { /* corpo vazio */ }
  if (!r.ok) {
    const detalhe = j?.detalhes?.find((d) => d.mensagem)?.mensagem;
    const msg = r.status === 429 ? 'Muitas tentativas. Espere alguns minutos e tente de novo.'
      : r.status >= 500 ? 'O servidor teve um problema. Tente de novo em instantes.'
      : (detalhe ?? j?.erro ?? 'Não foi possível concluir. Tente de novo.');
    throw new ErroConta(r.status, j?.codigo ?? `HTTP_${r.status}`, msg);
  }
  return j as T;
}

interface RespostaSessao { token: string; expiraEm: string; usuario: UsuarioApi; emailEnviado?: boolean }

function guardarSessao(j: RespostaSessao): UsuarioApi {
  salvarSessao({ token: j.token, expiraEm: j.expiraEm, usuarioId: j.usuario.id });
  return j.usuario;
}

export interface ResultadoEmail { usuario: UsuarioApi; emailEnviado?: boolean }

/** Usuário do app a partir do usuário da API (conta de e-mail). */
export const paraAuthUser = (r: ResultadoEmail, nomeDigitado?: string): AuthUser => ({
  nome: r.usuario.nome?.trim() || nomeDigitado?.trim() || r.usuario.email.split('@')[0] || 'Vizinho',
  email: r.usuario.email,
  ...(r.usuario.foto ? { foto: r.usuario.foto } : {}),
  provedor: 'email',
  nivel: nivelDoServidor(r.usuario.nivel),
  emailVerificado: r.usuario.emailVerificado ?? false,
});

/** Cria a conta; já deixa a sessão aberta (e-mail ainda sem confirmar). */
export async function cadastrarApi(d: { nome: string; email: string; senha: string }): Promise<ResultadoEmail> {
  const j = await chamarPublica<RespostaSessao>('POST', '/api/auth/cadastro', { nome: d.nome.trim(), email: d.email.trim(), senha: d.senha });
  return { usuario: guardarSessao(j), emailEnviado: j.emailEnviado };
}

export async function entrarComEmailApi(d: { email: string; senha: string }): Promise<ResultadoEmail> {
  const j = await chamarPublica<RespostaSessao>('POST', '/api/auth/entrar', { email: d.email.trim(), senha: d.senha });
  return { usuario: guardarSessao(j) };
}

export const esqueciSenhaApi = (email: string) =>
  chamarPublica<{ ok: true; mensagem: string }>('POST', '/api/auth/esqueci-senha', { email: email.trim() });

/** Define a senha nova pelo link do e-mail; o servidor já devolve a sessão. */
export async function redefinirSenhaApi(token: string, senha: string): Promise<ResultadoEmail> {
  const j = await chamarPublica<RespostaSessao>('POST', '/api/auth/redefinir-senha', { token, senha });
  return { usuario: guardarSessao(j) };
}

export const confirmarEmailApi = (token: string) =>
  chamarPublica<{ ok: true; jaConfirmado: boolean; email: string }>('POST', '/api/auth/confirmar-email', { token });

/** Reenvia o e-mail de confirmação (precisa de sessão). */
export async function reenviarConfirmacaoApi(): Promise<{ jaConfirmado: boolean; emailEnviado?: boolean }> {
  const s = lerSessao();
  if (!s) throw new SessaoExpirada('sem sessão');
  return chamarPublica('POST', '/api/auth/reenviar-confirmacao', {}, { authorization: `Bearer ${s.token}` });
}

/** Valida o e-mail digitado antes de chamar a API (mesma regra simples do servidor). */
export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** Mensagem de erro da senha, ou `''` se estiver ok (o servidor confere de novo). */
export function erroDeSenha(senha: string): string {
  if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (senha.length > 128) return 'A senha pode ter no máximo 128 caracteres.';
  return '';
}

// ---------- estado local <-> servidor

/** Preferências que vão para a conta (o resto do estado tem endpoint próprio). */
const CHAVES_PREFERENCIAS = ['onboardingFeito', 'bairro', 'visaoLista', 'listaUnidadePorRede', 'postagemAnonimaPadrao', 'termosAceitosVersao', 'perfilComplementar'] as const;

const ID_OK = /^[A-Za-z0-9._:~-]{1,64}$/;
const corta = (s: string, n: number) => s.slice(0, n);

export function preferenciasDe(e: EstadoUsuario): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const k of CHAVES_PREFERENCIAS) if (e[k] !== undefined) p[k] = e[k];
  // foto de perfil em data URL não cabe nas preferências
  if (e.perfilComplementar?.fotoPerfil?.startsWith('data:')) p.perfilComplementar = { ...e.perfilComplementar, fotoPerfil: '' };
  return p;
}

const listaDe = (e: EstadoUsuario) =>
  e.lista.filter((i) => ID_OK.test(i.id) && i.texto.trim()).slice(0, 500).map((i) => ({ id: i.id, texto: corta(i.texto.trim(), 300), feito: i.feito }));

const atividadeDe = (a: Atividade) => ({
  id: a.id, tipo: a.tipo, titulo: corta(a.titulo, 300) || '-', detalhe: corta(a.detalhe ?? '', 300),
  pontos: Math.max(0, Math.min(100, Math.round(a.pontos))), pendente: Boolean(a.pendente), quando: corta(a.quando ?? '', 40),
});

const reporteDe = (r: EstadoUsuario['reportes'][string]) => (typeof r === 'string' ? { motivo: r } : {
  motivo: r.motivo, ...(r.texto?.trim() ? { texto: corta(r.texto.trim(), 1000) } : {}), ...(r.precoVisto?.trim() ? { precoVisto: corta(r.precoVisto.trim(), 30) } : {}),
});

/** O que vai em `POST /api/me/sincronizar` no primeiro login (as postagens vão uma a uma, por causa das fotos). */
export function estadoParaSincronizar(e: EstadoUsuario) {
  return {
    lista: listaDe(e),
    favoritos: e.favoritos,
    ofertasSeguidas: e.ofertasSeguidas,
    ofertasOcultas: e.ofertasOcultas ?? [],
    mercadosSeguidos: e.mercadosSeguidos,
    colaboradoresSeguidos: e.colaboradoresSeguidos ?? [],
    preferencias: preferenciasDe(e),
    atividades: e.atividades.filter((a) => ID_OK.test(a.id)).slice(0, 1000).map(atividadeDe),
    reportes: Object.fromEntries(Object.entries(e.reportes).map(([id, r]) => [id, reporteDe(r)])),
    comentarios: e.comentarios.filter((c) => ID_OK.test(c.id) && c.texto.trim()).map((c) => ({ id: c.id, ofertaId: c.ofertaId, texto: corta(c.texto.trim(), 1000) })),
  };
}

/** Postagem (`POST /api/postagens`) a partir de uma contribuição do app. */
export function postagemDe(o: Oferta, mercados: Mercado[] = []) {
  const m = mercados.find((x) => x.id === o.mercadoId);
  return {
    id: o.id,
    mercadoId: o.mercadoId,
    ...(m ? { mercadoNome: m.nome } : {}),
    nome: corta(o.nome.trim(), 255),
    preco: o.preco,
    ...(o.precoDe ? { precoDe: o.precoDe } : {}),
    categoria: o.categoria,
    ...(o.unidade ? { unidade: corta(o.unidade, 100) } : {}),
    ...(o.marca ? { marca: corta(o.marca, 100) } : {}),
    ...(o.validadeFim ? { validadeFim: o.validadeFim } : {}),
    anonima: Boolean(o.anonima),
    ...(o.relacaoComLoja ? { relacaoComLoja: o.relacaoComLoja } : {}),
    ...(o.fotoUrl ? { fotoUrl: o.fotoUrl } : {}),
  };
}

const postagemValida = (o: Oferta) => ID_OK.test(o.id) && o.nome.trim().length >= 2 && o.preco > 0;

const ofertaDePostagem = (p: PostagemApi): Oferta => ({
  id: p.clienteId,
  mercadoId: p.mercadoId ?? '',
  nome: p.nome,
  preco: p.preco,
  ...(p.precoDe ? { precoDe: p.precoDe } : {}),
  mediaBairro: p.preco,
  categoria: p.categoria as Oferta['categoria'],
  foto: 'comunidade',
  ...(p.fotoId && p.status === 'aprovada' ? { fotoUrl: `${API_URL}/api/fotos/${p.fotoId}` } : {}),
  fonte: 'Comunidade',
  confirmacoes: 0,
  criadaPeloUsuario: true,
  emRevisao: p.status !== 'aprovada',
  anonima: p.anonima,
  ...(p.unidade ? { unidade: p.unidade } : {}),
  ...(p.marca ? { marca: p.marca } : {}),
  ...(p.validadeFim ? { validadeFim: p.validadeFim } : {}),
});

/**
 * Aplica o que está na conta sobre o estado do aparelho. Depois do `sincronizar` o servidor já tem a união,
 * então listas e conjuntos vêm dele; atividades, comentários e contribuições de outros aparelhos são acrescentados.
 */
export function aplicarEstadoRemoto(e: EstadoUsuario, r: EstadoRemoto): EstadoUsuario {
  const pref = r.preferencias ?? {};
  const prefs: Partial<EstadoUsuario> = {};
  for (const k of CHAVES_PREFERENCIAS) if (pref[k] !== undefined) (prefs as Record<string, unknown>)[k] = pref[k];
  if (prefs.perfilComplementar && e.perfilComplementar?.fotoPerfil && !prefs.perfilComplementar.fotoPerfil) {
    prefs.perfilComplementar = { ...prefs.perfilComplementar, fotoPerfil: e.perfilComplementar.fotoPerfil };
  }
  const idsAtiv = new Set(e.atividades.map((a) => a.id));
  const atividadesNovas: Atividade[] = r.atividades.filter((a) => !idsAtiv.has(a.id)).map((a) => ({ id: a.id, tipo: a.tipo, titulo: a.titulo, detalhe: a.detalhe, pontos: a.pontos, quando: a.quando, ...(a.pendente ? { pendente: true } : {}) }));
  const idsCom = new Set(e.comentarios.map((c) => c.id));
  const comentariosNovos: Comentario[] = r.comentarios.filter((c) => !idsCom.has(c.id)).map((c) => ({ id: c.id, ofertaId: c.ofertaId, texto: c.texto, autor: 'Você', quando: c.quando ?? '' }));
  const idsContrib = new Set(e.contribuicoes.map((o) => o.id));
  const contribNovas = (r.postagens ?? []).filter((p) => !idsContrib.has(p.clienteId)).map(ofertaDePostagem);
  const reportesRemotos = Object.fromEntries(Object.entries(r.reportes).map(([id, x]) => [id, {
    motivo: x.motivo, ...(x.texto ? { texto: x.texto } : {}), ...(x.precoVisto ? { precoVisto: x.precoVisto } : {}),
  } satisfies ReporteOferta]));
  return {
    ...e,
    ...prefs,
    lista: r.lista.map((i): ItemLista => ({ id: i.id, texto: i.texto, feito: i.feito })),
    favoritos: r.favoritos,
    ofertasSeguidas: r.ofertasSeguidas,
    mercadosSeguidos: r.mercadosSeguidos,
    colaboradoresSeguidos: r.colaboradoresSeguidos,
    ...(e.ofertasOcultas !== undefined || r.ofertasOcultas.length ? { ofertasOcultas: r.ofertasOcultas } : {}),
    reportes: { ...e.reportes, ...reportesRemotos },
    atividades: [...e.atividades, ...atividadesNovas],
    comentarios: [...e.comentarios, ...comentariosNovos],
    contribuicoes: [...e.contribuicoes, ...contribNovas],
    pontos: Math.max(e.pontos, r.usuario.pontos),
  };
}

// ---------- mudanças depois do primeiro login

/** Retrato do que já está no servidor, para mandar só o que mudou. */
export interface Retrato {
  lista: string;
  marcacoes: Record<string, string>;
  preferencias: string;
  reportes: Record<string, string>;
  atividades: Set<string>;
  comentarios: Set<string>;
  contribuicoes: Set<string>;
  lojas: Set<string>;
  verificacoes: Set<string>;
}

const MARCACOES = {
  favoritos: (e: EstadoUsuario) => e.favoritos,
  'ofertas-seguidas': (e: EstadoUsuario) => e.ofertasSeguidas,
  ocultas: (e: EstadoUsuario) => e.ofertasOcultas ?? [],
  'mercados-seguidos': (e: EstadoUsuario) => e.mercadosSeguidos,
  'colaboradores-seguidos': (e: EstadoUsuario) => e.colaboradoresSeguidos ?? [],
} as const;

export function retratar(e: EstadoUsuario): Retrato {
  return {
    lista: JSON.stringify(listaDe(e)),
    marcacoes: Object.fromEntries(Object.entries(MARCACOES).map(([k, f]) => [k, JSON.stringify([...new Set(f(e))].sort())])),
    preferencias: JSON.stringify(preferenciasDe(e)),
    reportes: Object.fromEntries(Object.entries(e.reportes).map(([id, r]) => [id, JSON.stringify(reporteDe(r))])),
    atividades: new Set(e.atividades.map((a) => a.id)),
    comentarios: new Set(e.comentarios.map((c) => c.id)),
    contribuicoes: new Set(e.contribuicoes.map((o) => o.id)),
    lojas: new Set((e.mercadosAdicionados ?? []).map((m) => m.id)),
    verificacoes: new Set((e.solicitacoesVerificacao ?? []).map((s) => s.id)),
  };
}

export interface Operacao { metodo: 'PUT' | 'POST' | 'PATCH' | 'DELETE'; caminho: string; corpo?: unknown }

const enc = encodeURIComponent;

/** Chamadas que levam o servidor do `antes` ao estado `e`. */
export function operacoes(antes: Retrato, e: EstadoUsuario): Operacao[] {
  const depois = retratar(e);
  const ops: Operacao[] = [];
  if (depois.lista !== antes.lista) ops.push({ metodo: 'PUT', caminho: '/api/me/lista', corpo: { itens: JSON.parse(depois.lista) as unknown } });
  for (const [tipo, f] of Object.entries(MARCACOES)) {
    if (depois.marcacoes[tipo] !== antes.marcacoes[tipo]) ops.push({ metodo: 'PUT', caminho: `/api/me/marcacoes/${tipo}`, corpo: { ids: [...new Set(f(e))] } });
  }
  if (depois.preferencias !== antes.preferencias) ops.push({ metodo: 'PATCH', caminho: '/api/me', corpo: { preferencias: preferenciasDe(e) } });
  for (const [id, r] of Object.entries(depois.reportes)) {
    if (antes.reportes[id] !== r) ops.push({ metodo: 'PUT', caminho: `/api/me/reportes/${enc(id)}`, corpo: JSON.parse(r) as unknown });
  }
  for (const id of Object.keys(antes.reportes)) if (!(id in depois.reportes)) ops.push({ metodo: 'DELETE', caminho: `/api/me/reportes/${enc(id)}` });
  const novasAtiv = e.atividades.filter((a) => !antes.atividades.has(a.id) && ID_OK.test(a.id)).map(atividadeDe);
  for (let i = 0; i < novasAtiv.length; i += 100) ops.push({ metodo: 'POST', caminho: '/api/me/atividades', corpo: { atividades: novasAtiv.slice(i, i + 100) } });
  for (const c of e.comentarios) {
    if (!antes.comentarios.has(c.id) && ID_OK.test(c.id) && c.texto.trim()) ops.push({ metodo: 'POST', caminho: '/api/me/comentarios', corpo: { id: c.id, ofertaId: c.ofertaId, texto: corta(c.texto.trim(), 1000) } });
  }
  const mercados = e.mercadosAdicionados ?? [];
  for (const m of mercados) {
    if (!antes.lojas.has(m.id)) ops.push({ metodo: 'POST', caminho: '/api/locais', corpo: { tipo: 'nova', nome: corta(m.nome, 255), endereco: corta(m.endereco ?? '', 500), lat: m.lat, lng: m.lng, observacao: `Loja adicionada no app (id ${m.id}); posição aproximada.` } });
  }
  for (const o of e.contribuicoes) {
    if (!antes.contribuicoes.has(o.id) && o.criadaPeloUsuario !== false && postagemValida(o)) ops.push({ metodo: 'POST', caminho: '/api/postagens', corpo: postagemDe(o, mercados) });
  }
  for (const s of e.solicitacoesVerificacao ?? []) {
    if (!antes.verificacoes.has(s.id) && s.logoUrlPendente.startsWith('data:')) ops.push(verificacaoOp(s));
  }
  return ops;
}

const verificacaoOp = (s: SolicitacaoVerificacaoLoja): Operacao => ({ metodo: 'POST', caminho: `/api/mercados/${enc(s.mercadoId)}/verificacao`, corpo: { logoUrl: s.logoUrlPendente } });

/** Primeiro login: as contribuições, lojas e verificações que estavam só no aparelho (o resto vai no `sincronizar`). */
export function operacoesIniciais(e: EstadoUsuario): Operacao[] {
  const vazio: Retrato = { ...retratar(e), atividades: new Set(), comentarios: new Set(), contribuicoes: new Set(), lojas: new Set(), verificacoes: new Set() };
  return operacoes(vazio, e).filter((o) => o.caminho === '/api/postagens' || o.caminho === '/api/locais' || o.caminho.endsWith('/verificacao'));
}
