import type { ArtName } from '../art/art';
import { chaveProdutoImagem } from './chaveProduto';
import { inferirCategoriaIlustracao } from './categoriaIlustracao';
import { resolverImagemGerada } from './imagemGerada';
import type { Oferta } from './types';

export interface ImagemProdutoExterna {
  imageUrl: string;
  produtoUrl: string;
  license: 'CC BY-SA';
  offNome?: string;
  marca?: string;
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

function srcIlustracaoIa(
  chave: string,
  ctx: ContextoImagemOferta | undefined,
): string | null {
  const slug = ctx?.tiposIlustracao?.porChave?.[chave];
  if (!slug) return null;
  const manifest = ctx?.manifestIa;
  if (!manifest?.slugs?.includes(slug)) return null;
  return manifest.paths?.[slug] ?? `/img/ia/${slug}.webp`;
}

export function resolverImagemOferta(
  o: Pick<Oferta, 'nome' | 'marca' | 'foto' | 'fotoUrl' | 'imagemLojaUrl' | 'arte'>,
  imagensCatalogo: Record<string, ImagemProdutoExterna> | null | undefined,
  ctx?: ContextoImagemOferta,
): ImagemOfertaResolvida {
  const loja = o.imagemLojaUrl ?? (o.fotoUrl && o.foto !== 'comunidade' ? o.fotoUrl : undefined);
  if (loja) {
    return { modo: 'loja', src: loja, mostrarSeloIlustrativo: false };
  }

  const chave = chaveProdutoImagem(o.nome, o.marca);
  const off = imagensCatalogo?.[chave];
  if (off?.imageUrl) {
    return {
      modo: 'openfoodfacts',
      src: off.imageUrl,
      mostrarSeloIlustrativo: false,
      creditoOff: { label: 'Foto: Open Food Facts', href: off.produtoUrl },
    };
  }

  if (o.foto === 'comunidade' && o.fotoUrl) {
    return { modo: 'loja', src: o.fotoUrl, mostrarSeloIlustrativo: false };
  }

  const ia = srcIlustracaoIa(chave, ctx);
  if (ia) {
    return {
      modo: 'ilustracao',
      src: ia,
      mostrarSeloIlustrativo: true,
    };
  }

  const gerada = resolverImagemGerada(o.nome, o.marca);
  if (gerada) {
    return {
      modo: 'ilustracao',
      src: gerada.src,
      mostrarSeloIlustrativo: true,
    };
  }

  const inf = inferirCategoriaIlustracao(o.nome, o.marca);
  if (inf.confiante && !inf.generico) {
    return {
      modo: 'ilustracao',
      arte: inf.arte,
      mostrarSeloIlustrativo: true,
    };
  }

  if (inf.confiante && inf.generico) {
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