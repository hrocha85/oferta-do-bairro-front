/**
 * Cliente da API de administração (`/api/admin/*`). Só com sessão de administrador (login Google, nível `admin`);
 * o servidor é quem decide: aqui a checagem de nível serve só para esconder o painel de quem não tem acesso.
 */
import { API_URL, apiAtiva } from '../data/api';
import { lerSessao, limparSessao, SessaoExpirada } from '../data/contaApi';

export class SemPermissao extends Error {}
export class ErroAdmin extends Error {
  readonly status: number;
  readonly codigo: string | undefined;
  constructor(status: number, mensagem: string, codigo?: string) { super(mensagem); this.status = status; this.codigo = codigo; }
}

export const NIVEIS = ['cadastrado', 'colaborador', 'moderador', 'lojista', 'admin'] as const;
export type NivelAdmin = (typeof NIVEIS)[number];
export type StatusModeracao = 'pendente' | 'aprovada' | 'rejeitada';

type Params = Record<string, string | number | boolean | undefined | null>;

export function montarUrl(caminho: string, params: Params = {}): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  return `${API_URL}${caminho}${qs.size ? `?${qs}` : ''}`;
}

/** Mensagem do servidor (`{ erro: "texto", codigo }`; erros de validação trazem `detalhes`). */
export async function mensagemDeErro(r: Pick<Response, 'status' | 'json'>): Promise<{ mensagem: string; codigo?: string }> {
  try {
    const j = (await r.json()) as { erro?: string; codigo?: string; detalhes?: { campo?: string; mensagem?: string }[] };
    const det = j.detalhes?.[0] ? ` (${[j.detalhes[0].campo, j.detalhes[0].mensagem].filter(Boolean).join(': ')})` : '';
    return { mensagem: `${j.erro ?? `Erro ${r.status}`}${det}`, ...(j.codigo ? { codigo: j.codigo } : {}) };
  } catch {
    return { mensagem: `Erro ${r.status}` };
  }
}

async function chamar(metodo: string, caminho: string, params?: Params, corpo?: unknown, signal?: AbortSignal): Promise<Response> {
  const s = lerSessao();
  if (!s) throw new SessaoExpirada('sem sessão');
  const r = await fetch(montarUrl(caminho, params), {
    method: metodo,
    headers: { authorization: `Bearer ${s.token}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal,
  });
  if (r.status === 401) { limparSessao(); throw new SessaoExpirada('sessão expirada'); }
  if (r.status === 403) { const m = await mensagemDeErro(r); if (m.codigo !== 'CONTA_BLOQUEADA') throw new SemPermissao('sem permissão'); throw new ErroAdmin(403, m.mensagem, m.codigo); }
  if (!r.ok) { const m = await mensagemDeErro(r); throw new ErroAdmin(r.status, m.mensagem, m.codigo); }
  return r;
}

export const admGet = async <T>(caminho: string, params?: Params, signal?: AbortSignal): Promise<T> => (await chamar('GET', caminho, params, undefined, signal)).json() as Promise<T>;
export const admEnviar = async <T = unknown>(metodo: 'POST' | 'PATCH', caminho: string, corpo: unknown): Promise<T> => (await chamar(metodo, caminho, undefined, corpo)).json() as Promise<T>;

/** Foto pendente: o endpoint exige o header de autorização, então vem como blob (a `<img>` não consegue mandá-lo). */
export async function admBlobFoto(id: string, signal?: AbortSignal): Promise<Blob> {
  return (await chamar('GET', `/api/admin/fotos/${encodeURIComponent(id)}/arquivo`, undefined, undefined, signal)).blob();
}

export async function ehAdmin(signal?: AbortSignal): Promise<boolean> {
  if (!apiAtiva) return false;
  const r = await chamar('GET', '/api/me', undefined, undefined, signal);
  const j = (await r.json()) as { usuario?: { nivel?: string } };
  return j.usuario?.nivel === 'admin';
}

// ---------- tipos das respostas

export interface Resumo {
  usuarios: { total: number; novos7d: number; bloqueados: number; porNivel: Record<string, number> };
  ofertas: { total: number; vigentes: number; pendentes: number; rejeitadas: number };
  lojas: { total: number; ativas: number; semHorario: number; semCoordenada: number };
  pendentes: { postagens: number; fotos: number; solicitacoes: number; solicitacoesPorTipo: Record<string, number>; reportes: number; comentarios: number; ofertas: number };
  joinhas: { total: number; ultimas24h: number; deUsuariosLogados: number };
  ultimasImportacoes: { id: number; referencia: string; origem: string; recebidoEm: string; ofertasRecebidas: number; novas: number; atualizadas: number }[];
}

export interface PostagemAdm {
  id: string; nome: string; preco: number; precoDe: number | null; categoria: string; unidade: string | null; marca: string | null; validadeFim: string | null;
  mercadoId: string | null; mercadoNome: string | null; fotoId: string | null; anonima: boolean; status: StatusModeracao; motivoRejeicao: string | null;
  criadoEm: string; autorNome?: string | null; autorEmail?: string | null; distanciaM: number | null;
}
export interface FotoAdm { id: string; tipo: string; alvoTipo: string | null; alvoId: string | null; bytes: number; status: StatusModeracao; criadoEm: string; usuarioId: string | null }
export interface SolicitacaoAdm {
  id: number; tipo: string; usuarioId: string | null; mercadoId: string | null; fotoId: string | null; dados: Record<string, unknown>; status: StatusModeracao;
  observacaoAdmin: string | null; criadoEm: string;
}
export interface OfertaAdm {
  id: string; nome: string; marca: string | null; unidade: string | null; categoria: string; preco: number; precoDe: number | null; fonte: string; origem: string;
  validadeFim: string | null; status: StatusModeracao; motivoRejeicao: string | null; mercadoIds: string[];
}
export interface ListaOfertas { total: number; porStatus: Record<StatusModeracao, number>; itens: OfertaAdm[] }
export interface LojaAdm {
  id: string; nome: string; nomeCurto: string | null; rede: string | null; endereco: string | null; horario: string | null; lat: number | null; lng: number | null;
  ativo: boolean; ficticio: boolean; verificado: boolean; observacao: string | null; ofertasAprovadas: number; semHorario: boolean; contato: Record<string, string>;
}
export interface UsuarioAdm {
  id: string; email: string; nome: string | null; foto: string | null; nivel: NivelAdmin; pontos: number; bloqueado: boolean; bloqueadoMotivo: string | null;
  criadoEm: string; ultimoLoginEm: string | null; postagens: number; joinhas: number;
}
export interface ImportacaoAdm {
  id: number; referencia: string; origem: string; descricao: string | null; recebidoEm: string; coletadoEm: string | null; lojasRecebidas: number; ofertasRecebidas: number;
  novas: number; atualizadas: number; semMudanca: number; ignoradas: number; aprovadasAuto: number; ofertasNaColeta: number;
}
export interface ReporteAdm {
  id: number; ofertaId: string; ofertaNome: string | null; ofertaPreco: number | null; motivo: string; texto: string | null; precoVisto: string | null; status: StatusModeracao;
  criadoEm: string; usuarioEmail: string; usuarioNome: string | null;
}
export interface ComentarioAdm { id: string; ofertaId: string; ofertaNome: string | null; texto: string; status: StatusModeracao; criadoEm: string; usuarioEmail: string; usuarioNome: string | null }
export interface Pagina<T> { total: number; itens: T[] }
export interface ItemAuditoria { id: number; quem: string; acao: string; alvo: string | null; criadoEm: string }
