import { useMemo } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { agruparOfertasParaLista, type UnidadeOfertaAgrupada } from './agruparOfertas';
import { idsOfertasApi } from './api';
import { contextoImagemDoCatalogo } from './contextoImagemCatalogo';
import { filtrarOfertasVisiveis } from './deslizarOferta';
import { useGeolocalizacao } from './geolocalizacao';
import { useApp } from './store';
import { compararOfertasCatalogo, grupoCatalogoOferta, type OrdemOfertas } from './ordenarOfertas';
import { ordenarOfertasPorTierImagem } from './tierImagemOferta';
import type { Categoria, Oferta } from './types';
import { useApiQuery } from './useApiQuery';
import { useRotuloBairroCabecalho } from './useRotuloBairroCabecalho';
import { buscaTolerante, obterIndiceBusca } from './indiceBusca';
import { buscaOfertas } from './util';

export type { OrdemOfertas } from './ordenarOfertas';

export interface FiltrosOfertas {
  q: string;
  categoria: Categoria | null;
  lojaSelecionada: string | null;
  campanha: string | null;
  abaSeguindo: boolean;
  ordemUsuario: OrdemOfertas | null;
}

export interface ResultadoOfertasFiltradas {
  filtradas: Oferta[];
  lista: { oferta: Oferta; outrasUnidades: UnidadeOfertaAgrupada[] }[];
  ordemEfetiva: OrdemOfertas;
  podeOrdenarDistancia: boolean;
  seguidosIds: string[];
  /** Quando a busca exata não achou nada e mostramos resultados parecidos (erro de digitação). */
  buscaAproximada: { digitado: string; corrigida: string } | null;
}

export function useOfertasFiltradas({
  q,
  categoria,
  lojaSelecionada,
  campanha,
  abaSeguindo,
  ordemUsuario,
}: FiltrosOfertas): ResultadoOfertasFiltradas {
  const { ofertas, cat, e, mercado } = useApp();
  const { isAuthenticated } = useAuth();
  const flags = useFeatureFlags();
  const { temLocalizacao, distanciaEfetiva } = useGeolocalizacao();
  const { temBairro: temBairroCabecalho } = useRotuloBairroCabecalho();

  const temBairro = temBairroCabecalho || !!e.bairro.trim();
  const podeOrdenarDistancia = temLocalizacao || temBairro;
  const ordemPadrao: 'distancia' | 'preco' = podeOrdenarDistancia ? 'distancia' : 'preco';
  const ordemEfetiva: OrdemOfertas =
    ordemUsuario === null
      ? ordemPadrao
      : !podeOrdenarDistancia && ordemUsuario === 'distancia'
        ? 'preco'
        : ordemUsuario;

  const idsApi = useApiQuery(`${q.trim()}|${categoria ?? ''}`, (s) => idsOfertasApi({ q, categoria }, s));
  const ctxImagem = useMemo(() => contextoImagemDoCatalogo(cat), [cat]);
  const seguidosIds = useMemo(() => e.colaboradoresSeguidos ?? [], [e.colaboradoresSeguidos]);
  const ofertasOcultas = useMemo(() => e.ofertasOcultas ?? [], [e.ofertasOcultas]);

  const visiveis = useMemo(() => filtrarOfertasVisiveis(ofertas, ofertasOcultas), [ofertas, ofertasOcultas]);

  // Busca exata (sem acento e sem diferença de maiúsculas); se não achar nada, tenta resultados parecidos.
  const busca = useMemo(() => {
    const exata = buscaOfertas(visiveis, cat.mercados, q);
    if (exata.length || !q.trim()) return { ofertas: exata, aproximada: null };
    const tol = buscaTolerante(obterIndiceBusca(ofertas, cat.mercados), visiveis, q);
    if (!tol) return { ofertas: exata, aproximada: null };
    return { ofertas: tol.ofertas, aproximada: { digitado: q.trim(), corrigida: tol.corrigida } };
  }, [visiveis, ofertas, cat.mercados, q]);

  const filtradas = useMemo(() => {
    let l = busca.ofertas;
    if (categoria) l = l.filter((o) => o.categoria === categoria);
    if (campanha) l = l.filter((o) => o.campanha === campanha);
    if (idsApi) {
      const minhas = new Set(e.contribuicoes.map((o) => o.id));
      const locais = new Set(l.filter((o) => minhas.has(o.id)).map((o) => o.id));
      l = visiveis.filter((o) => idsApi.has(o.id) || locais.has(o.id));
      if (categoria) l = l.filter((o) => o.categoria === categoria);
      if (campanha) l = l.filter((o) => o.campanha === campanha);
    }
    if (lojaSelecionada) {
      l = l.filter((o) => o.mercadoId === lojaSelecionada);
    }
    const cacheDist = new Map<string, number | null | undefined>();
    const dist = (id: string) => {
      if (cacheDist.has(id)) return cacheDist.get(id);
      const d = distanciaEfetiva(mercado(id));
      cacheDist.set(id, d);
      return d;
    };
    const comparadorPrimario = (a: Oferta, b: Oferta) =>
      compararOfertasCatalogo(a, b, ordemEfetiva, (mid) => dist(mid) ?? 9e9);
    const ordenarLista = (listaBase: Oferta[]) =>
      ordenarOfertasPorTierImagem(
        listaBase,
        comparadorPrimario,
        cat.imagensProduto,
        ctxImagem,
        (a, b) => grupoCatalogoOferta(a) - grupoCatalogoOferta(b),
      );

    if (flags.seguirColaboradores && abaSeguindo) {
      if (!isAuthenticated) return [];
      const setSeguidos = new Set(seguidosIds);
      return ordenarLista(
        l.filter((o) => !o.anonima && !o.emRevisao && !!o.autorId && setSeguidos.has(o.autorId)),
      );
    }
    return ordenarLista(l);
  }, [
    visiveis,
    busca,
    cat.mercados,
    cat.imagensProduto,
    ctxImagem,
    categoria,
    campanha,
    lojaSelecionada,
    mercado,
    idsApi,
    e.contribuicoes,
    ordemEfetiva,
    distanciaEfetiva,
    flags.seguirColaboradores,
    abaSeguindo,
    isAuthenticated,
    seguidosIds,
  ]);

  const lista = useMemo(() => {
    if (flags.seguirColaboradores && abaSeguindo) {
      return filtradas.map((oferta) => ({ oferta, outrasUnidades: [] as UnidadeOfertaAgrupada[] }));
    }
    return agruparOfertasParaLista(filtradas, mercado, distanciaEfetiva);
  }, [filtradas, flags.seguirColaboradores, abaSeguindo, mercado, distanciaEfetiva]);

  return { filtradas, lista, ordemEfetiva, podeOrdenarDistancia, seguidosIds, buscaAproximada: busca.aproximada };
}
