/**
 * Joinhas ("Valeu!") contados entre todos os usuários via API (`oferta-do-bairro-back`).
 * Sem `VITE_API_URL` nada aqui faz chamada de rede: o app segue com o joinha só local.
 */
import { API_URL, apiAtiva } from './api';
import { headerSessao } from './contaApi';
import { queryClient } from './queryClient';

const CHAVE_DEVICE = 'odb:deviceId';
const LOTE_MAX = 100;
const ATRASO_LOTE_MS = 40;

export interface JoinhaServidor { total: number; meu: boolean }

/** Dados opcionais para a futura confirmação "perto da loja". */
export interface GeoJoinha { lat?: number; lng?: number; distanciaM?: number; perto?: boolean; precisaoM?: number; /** com a loja o servidor calcula distância e "perto" */ mercadoId?: string }

type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function novoUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = new Uint8Array(16);
  if (typeof crypto !== 'undefined') crypto.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Id anônimo deste aparelho (uuid), criado na primeira vez e guardado no localStorage. */
export function obterDeviceId(storage: Armazenamento | undefined = typeof localStorage === 'undefined' ? undefined : localStorage): string {
  try {
    const atual = storage?.getItem(CHAVE_DEVICE);
    if (atual && UUID.test(atual)) return atual;
  } catch { /* storage bloqueado */ }
  const novo = novoUuid();
  try { storage?.setItem(CHAVE_DEVICE, novo); } catch { /* sem persistência: vale só nesta sessão */ }
  return novo;
}

/** Contagem exibida: base do catálogo + joinhas do servidor, trocando o voto do servidor pelo local (que é o mais novo). */
export function contagemExibida(base: number, servidor: JoinhaServidor | undefined, euVotei: boolean): number {
  if (!servidor) return base + (euVotei ? 1 : 0);
  return Math.max(0, base + servidor.total + (euVotei ? 1 : 0) - (servidor.meu ? 1 : 0));
}

/** Agrupa pedidos de vários cartões em poucas chamadas em lote. */
export function criarBatcher(
  buscarLote: (ids: string[]) => Promise<Map<string, JoinhaServidor>>,
  atrasoMs = ATRASO_LOTE_MS,
  loteMax = LOTE_MAX,
) {
  let fila = new Map<string, Array<{ ok: (v: JoinhaServidor) => void; erro: (e: unknown) => void }>>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function descarregar() {
    timer = undefined;
    const atual = fila;
    fila = new Map();
    const ids = [...atual.keys()];
    for (let i = 0; i < ids.length; i += loteMax) {
      const lote = ids.slice(i, i + loteMax);
      try {
        const r = await buscarLote(lote);
        for (const id of lote) for (const w of atual.get(id) ?? []) w.ok(r.get(id) ?? { total: 0, meu: false });
      } catch (err) {
        for (const id of lote) for (const w of atual.get(id) ?? []) w.erro(err);
      }
    }
  }

  return (id: string) =>
    new Promise<JoinhaServidor>((ok, erro) => {
      const lista = fila.get(id) ?? [];
      lista.push({ ok, erro });
      fila.set(id, lista);
      timer ??= setTimeout(() => { void descarregar(); }, atrasoMs);
    });
}

async function buscarLoteApi(ids: string[]): Promise<Map<string, JoinhaServidor>> {
  const qs = new URLSearchParams({ ids: ids.join(','), deviceId: obterDeviceId() });
  const r = await fetch(`${API_URL}/api/joinhas?${qs}`);
  if (!r.ok) throw new Error(`API ${r.status} em /api/joinhas`);
  const j = (await r.json()) as { itens: Record<string, number>; meus: string[] };
  const meus = new Set(j.meus);
  return new Map(ids.map((id) => [id, { total: j.itens[id] ?? 0, meu: meus.has(id) }]));
}

export const carregarJoinha = criarBatcher(buscarLoteApi);

export const chaveJoinha = (ofertaId: string) => ['joinha', ofertaId] as const;

/** Envia (ou retira) o joinha. Devolve a contagem do servidor, ou `null` se a API está desligada ou falhou. */
export async function enviarJoinhaApi(ofertaId: string, votar: boolean, geo: GeoJoinha = {}): Promise<JoinhaServidor | null> {
  if (!apiAtiva) return null;
  try {
    const url = `${API_URL}/api/ofertas/${encodeURIComponent(ofertaId)}/joinha`;
    const r = await fetch(url, {
      method: votar ? 'POST' : 'DELETE',
      // logado: o servidor liga o joinha à conta (o aparelho continua sendo a chave)
      headers: { 'content-type': 'application/json', ...headerSessao() },
      body: JSON.stringify({ deviceId: obterDeviceId(), ...(votar ? geo : {}) }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { total: number; votou: boolean };
    const novo = { total: j.total, meu: j.votou };
    queryClient.setQueryData(chaveJoinha(ofertaId), novo);
    return novo;
  } catch {
    return null;
  }
}
