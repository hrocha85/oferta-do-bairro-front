import { idCatalogoOferta } from '../data/agruparOfertas';
import type { ItemLista, Mercado, Oferta } from '../data/types';
import { melhorOferta } from '../data/util';

export interface LinhaListaResolvida {
  item: ItemLista;
  melhor?: Oferta;
  /** Unidade usada para agrupar a lista (visão por mercado). */
  mercadoGrupoId: string;
  unidadesValidas: string[];
  redeKey?: string;
  nota?: string;
  /** Item não tem oferta na unidade escolhida para a rede. */
  avisoUnidade?: string;
}

export function chaveRedeLista(m: Mercado | undefined): string {
  if (!m) return '_';
  return m.rede?.trim() || m.nomeCurto || m.id;
}

function variantesMesmaOferta(catalogId: string, preco: number, candidatas: Oferta[]): Oferta[] {
  return candidatas.filter((o) => idCatalogoOferta(o.id) === catalogId && o.preco === preco);
}

function ordenarMercadosPorProximidade(
  ids: string[],
  distanciaEfetiva: (m: Mercado | undefined) => number,
  mercado: (id: string) => Mercado | undefined,
  usarProximidade: boolean,
): string[] {
  const validos = ids.filter((id) => mercado(id));
  return [...validos].sort((a, b) => {
    if (!usarProximidade) return a.localeCompare(b, 'pt-BR');
    return distanciaEfetiva(mercado(a)) - distanciaEfetiva(mercado(b)) || a.localeCompare(b, 'pt-BR');
  });
}

export function resolverLinhasLista(
  lista: ItemLista[],
  ofertas: Oferta[],
  mercado: (id: string) => Mercado | undefined,
  distanciaEfetiva: (m: Mercado | undefined) => number,
  listaUnidadePorRede: Record<string, string> | undefined,
  temLocalizacao: boolean,
  bairro: string,
): LinhaListaResolvida[] {
  const locConhecida = temLocalizacao || !!bairro.trim();
  const prefs = listaUnidadePorRede ?? {};

  return lista.map((item) => {
    const { melhor: melhorBruto, candidatas } = melhorOferta(item, ofertas);
    if (!melhorBruto) {
      return { item, mercadoGrupoId: '_', unidadesValidas: [] };
    }

    const catalogId = idCatalogoOferta(melhorBruto.id);
    const variantes = variantesMesmaOferta(catalogId, melhorBruto.preco, candidatas);
    const unidadesValidas = variantes.map((v) => v.mercadoId);
    const redeKey = chaveRedeLista(mercado(melhorBruto.mercadoId));
    const prefRede = prefs[redeKey];

    const ordenadas = ordenarMercadosPorProximidade(unidadesValidas, distanciaEfetiva, mercado, locConhecida);
    const padraoId = ordenadas[0] ?? melhorBruto.mercadoId;

    let mercadoGrupoId = padraoId;
    let melhor: Oferta = variantes.find((v) => v.mercadoId === padraoId) ?? melhorBruto;
    let avisoUnidade: string | undefined;

    if (prefRede) {
      if (unidadesValidas.includes(prefRede)) {
        mercadoGrupoId = prefRede;
        melhor = variantes.find((v) => v.mercadoId === prefRede) ?? melhor;
      } else {
        mercadoGrupoId = prefRede;
        avisoUnidade = 'Não disponível nesta unidade';
      }
    }

    const nota = !item.feito && candidatas.length > 1 && candidatas[1].preco - candidatas[0].preco >= 1
      ? 'melhor preço'
      : undefined;

    return {
      item,
      melhor,
      mercadoGrupoId,
      unidadesValidas,
      redeKey,
      nota,
      avisoUnidade,
    };
  });
}

export interface OpcaoUnidadeLista {
  mercadoId: string;
  mercado: Mercado;
  distM: number;
  validaParaTodos: boolean;
}

export function opcoesUnidadeGrupoLista(
  linhas: LinhaListaResolvida[],
  mercado: (id: string) => Mercado | undefined,
  distanciaEfetiva: (m: Mercado | undefined) => number,
): OpcaoUnidadeLista[] {
  const ids = new Set<string>();
  for (const l of linhas) {
    for (const id of l.unidadesValidas) ids.add(id);
  }
  const listasIds = linhas.map((l) => l.unidadesValidas);
  const comuns = listasIds.length
    ? listasIds.reduce((acc, cur) => acc.filter((id) => cur.includes(id)), [...listasIds[0] ?? []])
  : [];

  const comunsSet = new Set(comuns);
  const ordenados = [...ids].sort(
    (a, b) => distanciaEfetiva(mercado(a)) - distanciaEfetiva(mercado(b)) || a.localeCompare(b, 'pt-BR'),
  );

  return ordenados
    .map((mercadoId) => {
      const m = mercado(mercadoId);
      if (!m) return null;
      return {
        mercadoId,
        mercado: m,
        distM: distanciaEfetiva(m),
        validaParaTodos: comunsSet.has(mercadoId),
      };
    })
    .filter((x): x is OpcaoUnidadeLista => !!x);
}