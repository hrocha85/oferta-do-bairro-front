import type { Mercado, Oferta } from './types';
import { normChave } from './chaveProduto';

export interface UnidadeOfertaAgrupada {
  ofertaId: string;
  mercadoId: string;
  nomeMercado: string;
  distM: number;
}

export interface OfertaNaLista {
  /** Oferta representativa (unidade mais próxima). */
  oferta: Oferta;
  /** Demais unidades da mesma rede / mesmo produto-preço-validade. */
  outrasUnidades: UnidadeOfertaAgrupada[];
}

export function idCatalogoOferta(id: string): string {
  const i = id.indexOf('__');
  return i >= 0 ? id.slice(0, i) : id;
}

function chaveAgrupamento(o: Oferta, rede: string): string {
  const val = o.validadeFim ?? o.validade ?? '';
  const nome = normChave(o.nome);
  return `${rede}|${nome}|${o.preco.toFixed(2)}|${val}`;
}

/** Agrupa ofertas repetidas na mesma rede para listas agnósticas de loja (Home, busca). */
export function agruparOfertasParaLista(
  ofertas: Oferta[],
  mercadoPorId: (id: string) => Mercado | undefined,
  distanciaM: (m: Mercado) => number,
): OfertaNaLista[] {
  const grupos = new Map<string, Oferta[]>();
  const ordemChaves: string[] = [];

  for (const o of ofertas) {
    const m = mercadoPorId(o.mercadoId);
    const rede = m?.rede?.trim() || m?.nomeCurto || o.mercadoId;
    const catId = idCatalogoOferta(o.id);
    const chave =
      o.id.includes('__') && !o.criadaPeloUsuario
        ? `${rede}|cat:${catId}`
        : chaveAgrupamento(o, rede);
    if (!grupos.has(chave)) {
      grupos.set(chave, []);
      ordemChaves.push(chave);
    }
    grupos.get(chave)!.push(o);
  }

  const saida: OfertaNaLista[] = [];

  for (const chave of ordemChaves) {
    const grupo = grupos.get(chave)!;
    const ordenado = [...grupo].sort((a, b) => {
      const ma = mercadoPorId(a.mercadoId);
      const mb = mercadoPorId(b.mercadoId);
      const da = ma ? distanciaM(ma) : 9e9;
      const db = mb ? distanciaM(mb) : 9e9;
      return da - db || a.mercadoId.localeCompare(b.mercadoId, 'pt-BR');
    });
    const principal = ordenado[0];
    const outrasUnidades: UnidadeOfertaAgrupada[] = ordenado.slice(1).map((o) => {
      const m = mercadoPorId(o.mercadoId)!;
      return {
        ofertaId: o.id,
        mercadoId: o.mercadoId,
        nomeMercado: m.nomeCurto || m.nome,
        distM: distanciaM(m),
      };
    });
    saida.push({ oferta: principal, outrasUnidades });
  }

  return saida;
}

export function contagemCartoesRemovidosPeloAgrupamento(totalOfertas: number, grupos: OfertaNaLista[]): number {
  const cards = grupos.length;
  return Math.max(0, totalOfertas - cards);
}