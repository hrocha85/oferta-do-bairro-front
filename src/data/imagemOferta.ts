import type { ArtName } from '../art/art';
import { chaveProdutoImagem } from './chaveProduto';
import { extrairTamanhoProduto } from './tamanhoProduto';
import { inferirCategoriaIlustracao } from './categoriaIlustracao';
import { resolverImagemGerada } from './imagemGerada';
import type { Oferta } from './types';

export interface ImagemProdutoExterna {
  imageUrl: string;
  produtoUrl: string;
  /** "CC BY-SA" = Open Food Facts; "loja" = foto do catálogo/site da própria loja (sem selo ilustrativo). */
  license: 'CC BY-SA' | 'loja';
  offNome?: string;
  /** Embalagem informada pela fonte da foto (ex.: "200 ml"); usada para não mostrar a foto de outro tamanho. */
  offQuantity?: string;
  marca?: string;
  /** Loja de onde veio a foto, quando license = "loja". */
  fonteLoja?: string;
}

export interface ManifestIaImagens {
  version: number;
  /** Slugs com arquivo disponível (ou redirecionamento em paths). */
  slugs: string[];
  /** Até migrar tudo para /img/ia/, WebPs legados em /img/. */
  paths?: Record<string, string>;
}

export interface TiposIlustracaoCatalogo {
  porChave: Record<string, string>;
  tipos: Record<
    string,
    {
      nome: string;
      descricaoPrompt: string;
      categoria: string;
      quantidadeProdutos: number;
    }
  >;
}

export type ContextoImagemOferta = {
  tiposIlustracao?: TiposIlustracaoCatalogo | null;
  manifestIa?: ManifestIaImagens | null;
};

export type ModoImagemOferta = 'loja' | 'openfoodfacts' | 'ilustracao' | 'generico';

export interface ImagemOfertaResolvida {
  modo: ModoImagemOferta;
  src?: string;
  arte?: ArtName;
  mostrarSeloIlustrativo: boolean;
  creditoOff?: { label: string; href: string };
}

export type OpcoesResolverImagemOferta = {
  /** URLs que falharam no <img onError> — a cadeia segue para a próxima fonte. */
  srcsInvalidos?: ReadonlySet<string>;
};

/** URL não vazia e que ainda não falhou no carregamento. */
export function urlImagemUtilizavel(
  src: string | null | undefined,
  srcsInvalidos?: ReadonlySet<string>,
): src is string {
  if (typeof src !== 'string') return false;
  const t = src.trim();
  if (!t) return false;
  if (srcsInvalidos?.has(src) || srcsInvalidos?.has(t)) return false;
  return true;
}

function srcIlustracaoIa(
  chave: string,
  ctx: ContextoImagemOferta | undefined,
  srcsInvalidos?: ReadonlySet<string>,
): string | null {
  const slug = ctx?.tiposIlustracao?.porChave?.[chave];
  if (!slug) return null;
  const manifest = ctx?.manifestIa;
  if (!manifest?.slugs?.includes(slug)) return null;
  const src = manifest.paths?.[slug] ?? `/img/ia/${slug}.webp`;
  return urlImagemUtilizavel(src, srcsInvalidos) ? src : null;
}

/**
 * Foto do catálogo para esta oferta. Primeiro a chave com tamanho ("marca::nome@200ml", vinda das lojas);
 * depois a chave sem tamanho (Open Food Facts), descartada se a embalagem da foto for de outro tamanho.
 */
export function entradaCatalogoImagem(
  o: Pick<Oferta, 'nome' | 'marca' | 'unidade'>,
  imagensCatalogo: Record<string, ImagemProdutoExterna> | null | undefined,
): ImagemProdutoExterna | undefined {
  if (!imagensCatalogo) return undefined;
  const chave = chaveProdutoImagem(o.nome, o.marca);
  const tam = extrairTamanhoProduto(o.nome, o.unidade);
  const exata = tam ? imagensCatalogo[`${chave}@${tam.chave}`] : undefined;
  if (exata) return exata;
  const geral = imagensCatalogo[chave];
  if (!geral) return undefined;
  if (tam && geral.offQuantity) {
    const daFoto = extrairTamanhoProduto(geral.offQuantity, null);
    if (daFoto && daFoto.chave !== tam.chave && daFoto.chave !== 'por-kg' && tam.chave !== 'por-kg') return undefined;
  }
  return geral;
}

export function resolverImagemOferta(
  o: Pick<Oferta, 'nome' | 'marca' | 'foto' | 'fotoUrl' | 'imagemLojaUrl' | 'arte'> & { unidade?: string },
  imagensCatalogo: Record<string, ImagemProdutoExterna> | null | undefined,
  ctx?: ContextoImagemOferta,
  opcoes?: OpcoesResolverImagemOferta,
): ImagemOfertaResolvida {
  const invalidos = opcoes?.srcsInvalidos;

  const loja = o.imagemLojaUrl ?? (o.fotoUrl && o.foto !== 'comunidade' ? o.fotoUrl : undefined);
  if (urlImagemUtilizavel(loja, invalidos)) {
    return { modo: 'loja', src: loja.trim(), mostrarSeloIlustrativo: false };
  }

  const chave = chaveProdutoImagem(o.nome, o.marca);
  const off = entradaCatalogoImagem(o, imagensCatalogo);
  const offUrl = off?.imageUrl;
  if (off && urlImagemUtilizavel(offUrl, invalidos) && off.license === 'loja') {
    return { modo: 'loja', src: offUrl.trim(), mostrarSeloIlustrativo: false };
  }
  if (off && urlImagemUtilizavel(offUrl, invalidos)) {
    return {
      modo: 'openfoodfacts',
      src: offUrl.trim(),
      mostrarSeloIlustrativo: false,
      creditoOff: { label: 'Foto: Open Food Facts', href: off.produtoUrl },
    };
  }

  const fotoComunidade = o.foto === 'comunidade' ? o.fotoUrl : undefined;
  if (urlImagemUtilizavel(fotoComunidade, invalidos)) {
    return { modo: 'loja', src: fotoComunidade.trim(), mostrarSeloIlustrativo: false };
  }

  const ia = srcIlustracaoIa(chave, ctx, invalidos);
  if (ia) {
    return {
      modo: 'ilustracao',
      src: ia,
      mostrarSeloIlustrativo: true,
    };
  }

  const gerada = resolverImagemGerada(o.nome, o.marca);
  if (gerada && urlImagemUtilizavel(gerada.src, invalidos)) {
    return {
      modo: 'ilustracao',
      src: gerada.src,
      mostrarSeloIlustrativo: true,
    };
  }

  const inf = inferirCategoriaIlustracao(o.nome, o.marca);
  if (inf.confiante) {
    return {
      modo: 'ilustracao',
      arte: inf.arte,
      mostrarSeloIlustrativo: true,
    };
  }

  return {
    modo: 'generico',
    arte: 'produto' as ArtName,
    mostrarSeloIlustrativo: true,
  };
}
