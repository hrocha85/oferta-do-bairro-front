import { IBGE_PADRAO, STATIC_FLAGS } from '../config/featureFlags';
import { ofertaVigente } from './ofertasCatalogo';
import type { Mercado, Oferta } from './types';
import { norm } from './util';

export const LIMITE_CHIPS_LOJA = 5;

export interface LojaListaItem {
  mercado: Mercado;
  distM: number;
  ofertasVigentes: number;
  bairro?: string;
  cidade: string;
  bairroCidade: string;
}

export interface GrupoRedeLojas {
  rede: string;
  itens: LojaListaItem[];
  distMin: number;
  ofertasVigentes: number;
}

/** Nome da cidade a partir do IBGE (Santos quando o cadastro não informa). */
export function nomeCidadePorIbge(ibge?: string): string {
  const codigo = ibge ?? IBGE_PADRAO;
  return STATIC_FLAGS.locations.find((l) => l.ibge === codigo)?.nome ?? 'Santos';
}

/**
 * Bairro no padrão dos cadastros: "Rua X, 10 – Bairro, Cidade – SP, CEP".
 * Sem esse recorte, devolve undefined em vez de inventar um pedaço do logradouro.
 */
export function bairroDoEndereco(endereco: string | undefined): string | undefined {
  if (!endereco?.trim()) return undefined;
  const partido = endereco.split(/[–—]/);
  if (partido.length < 2) return undefined;
  const depoisDoLogradouro = partido[1]?.trim() ?? '';
  const bairro = depoisDoLogradouro.split(',')[0]?.trim();
  if (!bairro || /^(SP|RJ|MG)\b/i.test(bairro) || /^\d{5}-?\d{3}$/.test(bairro)) return undefined;
  return bairro;
}

export function cidadeDoMercado(m: Pick<Mercado, 'cidadeIbge' | 'endereco'>): string {
  const peloIbge = nomeCidadePorIbge(m.cidadeIbge);
  if (m.cidadeIbge) return peloIbge;
  const muni = m.endereco?.match(/,\s*([^,–—]+)\s*[–—]\s*[A-Z]{2}\b/);
  const nome = muni?.[1]?.trim();
  return nome || peloIbge;
}

export function rotuloBairroCidade(m: Pick<Mercado, 'cidadeIbge' | 'endereco'>): string {
  const cidade = cidadeDoMercado(m);
  const bairro = bairroDoEndereco(m.endereco);
  if (bairro && norm(bairro) !== norm(cidade)) return `${bairro}, ${cidade}`;
  return cidade;
}

export function contarOfertasVigentes(ofertas: readonly Oferta[]): Map<string, number> {
  const contas = new Map<string, number>();
  for (const o of ofertas) {
    if (!ofertaVigente(o)) continue;
    contas.set(o.mercadoId, (contas.get(o.mercadoId) ?? 0) + 1);
  }
  return contas;
}

function compararDistNome(a: LojaListaItem, b: LojaListaItem): number {
  return a.distM - b.distM || a.mercado.nomeCurto.localeCompare(b.mercado.nomeCurto, 'pt-BR');
}

export function listarLojasFolha(
  mercados: readonly Mercado[],
  ofertas: readonly Oferta[],
  dist: (m: Mercado) => number,
): LojaListaItem[] {
  const contas = contarOfertasVigentes(ofertas);
  return mercados.map((mercado) => {
    const bairro = bairroDoEndereco(mercado.endereco);
    const cidade = cidadeDoMercado(mercado);
    const bairroCidade = rotuloBairroCidade(mercado);
    return {
      mercado,
      distM: dist(mercado),
      ofertasVigentes: contas.get(mercado.id) ?? 0,
      bairro,
      cidade,
      bairroCidade,
    };
  });
}

export function filtrarLojasBusca(itens: readonly LojaListaItem[], q: string): LojaListaItem[] {
  const t = norm(q).trim();
  if (!t) return [...itens];
  return itens.filter((item) => {
    const m = item.mercado;
    const alvo = [m.nome, m.nomeCurto, m.rede, m.endereco, item.bairro, item.cidade, item.bairroCidade]
      .filter(Boolean)
      .join(' ');
    return norm(alvo).includes(t);
  });
}

/** Agrupa por rede (ou nome curto), com lojas sem oferta vigente no fim de cada grupo e grupos vazios por último. */
export function agruparLojasPorRede(itens: readonly LojaListaItem[]): GrupoRedeLojas[] {
  const mapa = new Map<string, LojaListaItem[]>();
  for (const item of itens) {
    const rede = item.mercado.rede?.trim() || item.mercado.nomeCurto;
    const arr = mapa.get(rede) ?? [];
    arr.push(item);
    mapa.set(rede, arr);
  }
  const grupos: GrupoRedeLojas[] = [...mapa.entries()].map(([rede, grupoItens]) => {
    const comOferta = grupoItens.filter((i) => i.ofertasVigentes > 0).sort(compararDistNome);
    const semOferta = grupoItens.filter((i) => i.ofertasVigentes === 0).sort(compararDistNome);
    const ofertasVigentes = grupoItens.reduce((s, i) => s + i.ofertasVigentes, 0);
    const ancora = comOferta.length ? comOferta : grupoItens;
    const distMin = Math.min(...ancora.map((i) => i.distM));
    return { rede, itens: [...comOferta, ...semOferta], distMin, ofertasVigentes };
  });
  return grupos.sort((a, b) => {
    const aZero = a.ofertasVigentes === 0 ? 1 : 0;
    const bZero = b.ofertasVigentes === 0 ? 1 : 0;
    if (aZero !== bZero) return aZero - bZero;
    return a.distMin - b.distMin || a.rede.localeCompare(b.rede, 'pt-BR');
  });
}

export function montarGruposFolhaLojas(
  mercados: readonly Mercado[],
  ofertas: readonly Oferta[],
  dist: (m: Mercado) => number,
  q = '',
): GrupoRedeLojas[] {
  return agruparLojasPorRede(filtrarLojasBusca(listarLojasFolha(mercados, ofertas, dist), q));
}

/**
 * Chips da fileira: as `limite` lojas mais próximas.
 * Se a selecionada não estiver nessa faixa, ela entra fixa no começo.
 */
export function chipsLojasVisiveis(
  mercados: readonly Mercado[],
  selecionadaId: string | null | undefined,
  dist: (m: Mercado) => number,
  limite = LIMITE_CHIPS_LOJA,
): Mercado[] {
  const ordenadas = [...mercados].sort(
    (a, b) => dist(a) - dist(b) || a.nomeCurto.localeCompare(b.nomeCurto, 'pt-BR'),
  );
  const top = ordenadas.slice(0, limite);
  if (!selecionadaId) return top;
  if (top.some((m) => m.id === selecionadaId)) return top;
  const sel = mercados.find((m) => m.id === selecionadaId);
  if (!sel) return top;
  return [sel, ...top];
}

export function rotuloContagemOfertas(n: number): string {
  if (n === 1) return '1 oferta';
  return `${n} ofertas`;
}
