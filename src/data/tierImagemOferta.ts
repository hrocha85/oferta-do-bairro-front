import type { Oferta } from './types';
import {
  resolverImagemOferta,
  type ImagemOfertaResolvida,
  type ImagemProdutoExterna,
  type ContextoImagemOferta,
} from './imagemOferta';

/** 0 = foto real (loja ou OFF); 1 = ilustração IA (WebP); 2 = ícone de categoria / genérico. */
export type TierImagemOferta = 0 | 1 | 2;

export function tierDeImagemResolvida(img: ImagemOfertaResolvida): TierImagemOferta {
  if (img.modo === 'loja' || img.modo === 'openfoodfacts') return 0;
  if (img.modo === 'ilustracao' && img.src) return 1;
  return 2;
}

export function tierImagemOferta(
  o: Pick<Oferta, 'nome' | 'marca' | 'foto' | 'fotoUrl' | 'imagemLojaUrl' | 'arte'>,
  imagensCatalogo: Record<string, ImagemProdutoExterna> | null | undefined,
  ctx?: ContextoImagemOferta,
): TierImagemOferta {
  return tierDeImagemResolvida(resolverImagemOferta(o, imagensCatalogo, ctx));
}

/** Ordem secundária estável: tier (foto real → IA → ícone), depois o comparador primário (preço, distância, etc.). */
export function ordenarOfertasPorTierImagem(
  ofertas: Oferta[],
  comparadorPrimario: (a: Oferta, b: Oferta) => number,
  imagensCatalogo: Record<string, ImagemProdutoExterna> | null | undefined,
  ctx?: ContextoImagemOferta,
  comparadorAntes?: (a: Oferta, b: Oferta) => number,
): Oferta[] {
  // O tier depende de resolver a imagem (normalização de texto, inferência de categoria): é calculado uma vez
  // por oferta, e não a cada comparação do sort (antes eram dezenas de milhares de chamadas por render).
  const itens = ofertas.map((o, i) => ({ o, i, tier: tierImagemOferta(o, imagensCatalogo, ctx) }));
  itens.sort((a, b) => {
    const antes = comparadorAntes?.(a.o, b.o) ?? 0;
    if (antes !== 0) return antes;
    const td = a.tier - b.tier;
    if (td !== 0) return td;
    const prim = comparadorPrimario(a.o, b.o);
    if (prim !== 0) return prim;
    return a.i - b.i;
  });
  return itens.map((x) => x.o);
}