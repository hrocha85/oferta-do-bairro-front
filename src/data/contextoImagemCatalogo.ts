import type { Catalogo } from './repository';
import type { ContextoImagemOferta } from './imagemOferta';

export function contextoImagemDoCatalogo(cat: Pick<Catalogo, 'tiposIlustracao' | 'manifestIa'>): ContextoImagemOferta {
  return {
    tiposIlustracao: cat.tiposIlustracao,
    manifestIa: cat.manifestIa,
  };
}