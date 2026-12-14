import { useCallback, useMemo, useState } from 'react';
import type { Oferta } from './types';
import {
  resolverImagemOferta,
  type ContextoImagemOferta,
  type ImagemOfertaResolvida,
  type ImagemProdutoExterna,
} from './imagemOferta';

export interface UsoImagemOferta {
  img: ImagemOfertaResolvida;
  /** True enquanto a URL atual ainda não disparou onLoad (Skeleton visível). */
  carregando: boolean;
  onLoad: () => void;
  onError: () => void;
  refImagem: (el: HTMLImageElement | null) => void;
}

function identidadeOferta(
  o: Pick<Oferta, 'nome' | 'marca' | 'foto' | 'fotoUrl' | 'imagemLojaUrl'> & { unidade?: string },
): string {
  return `${o.nome}|${o.marca ?? ''}|${o.unidade ?? ''}|${o.foto ?? ''}|${o.fotoUrl ?? ''}|${o.imagemLojaUrl ?? ''}`;
}

/**
 * Resolve a foto da oferta e, se a URL falhar, avança na cadeia
 * (loja → Open Food Facts → IA → ícone) sem loop de onError.
 */
export function useImagemOferta(
  o: Pick<Oferta, 'nome' | 'marca' | 'foto' | 'fotoUrl' | 'imagemLojaUrl' | 'arte'> & { unidade?: string },
  imagensProduto?: Record<string, ImagemProdutoExterna> | null,
  contextoImagem?: ContextoImagemOferta,
): UsoImagemOferta {
  const identidade = identidadeOferta(o);
  const [identidadeAtual, setIdentidadeAtual] = useState(identidade);
  const [srcsInvalidos, setSrcsInvalidos] = useState<Set<string>>(() => new Set());
  const [srcCarregada, setSrcCarregada] = useState<string | null>(null);

  if (identidadeAtual !== identidade) {
    setIdentidadeAtual(identidade);
    setSrcsInvalidos(new Set());
    setSrcCarregada(null);
  }

  const img = useMemo(
    () => resolverImagemOferta(o, imagensProduto, contextoImagem, { srcsInvalidos }),
    // Campos que alteram a resolução; o objeto `o` muda de identidade a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o.nome, o.marca, o.unidade, o.foto, o.fotoUrl, o.imagemLojaUrl, o.arte, imagensProduto, contextoImagem, srcsInvalidos],
  );

  const srcAtual = img.src;
  const carregando = !!srcAtual && srcCarregada !== srcAtual;

  const onLoad = useCallback(() => {
    if (srcAtual) setSrcCarregada(srcAtual);
  }, [srcAtual]);

  const onError = useCallback(() => {
    if (!srcAtual) return;
    setSrcsInvalidos((prev) => {
      if (prev.has(srcAtual)) return prev;
      const next = new Set(prev);
      next.add(srcAtual);
      return next;
    });
  }, [srcAtual]);

  const refImagem = useCallback(
    (el: HTMLImageElement | null) => {
      if (!el || !srcAtual) return;
      if (!el.complete) return;
      if (el.naturalWidth > 0) {
        queueMicrotask(() => setSrcCarregada(srcAtual));
      } else {
        queueMicrotask(() => {
          setSrcsInvalidos((prev) => {
            if (prev.has(srcAtual)) return prev;
            const next = new Set(prev);
            next.add(srcAtual);
            return next;
          });
        });
      }
    },
    [srcAtual],
  );

  return { img, carregando, onLoad, onError, refImagem };
}
