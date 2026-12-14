import { useEffect, useMemo, useState } from 'react';
import { obterIndiceBusca, sugerirBusca, type FiltroOferta, type IndiceBusca, type Sugestao } from './indiceBusca';
import { useApp } from './store';

const ATRASO_MS = 120;

/** Valor que só muda depois de `ms` sem novas mudanças (esvaziar o campo vale na hora). */
export function useValorComPausa(valor: string, ms: number): string {
  const [v, setV] = useState(valor);
  useEffect(() => {
    if (!valor.trim()) { setV(valor); return; }
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

type ComIdle = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * Sugestões da busca. O índice é montado fora do primeiro desenho da tela (navegador ocioso, ou na hora se a
 * pessoa tocar no campo antes) e as sugestões esperam ~120 ms de pausa na digitação para não pesar no celular.
 */
export function useSugestoesBusca(q: string, ativo: boolean, filtro?: FiltroOferta): { sugestoes: Sugestao[]; carregando: boolean } {
  const { ofertas, cat } = useApp();
  const [indice, setIndice] = useState<IndiceBusca | null>(null);
  const qAtrasado = useValorComPausa(q, ATRASO_MS);

  useEffect(() => {
    const montar = () => setIndice(obterIndiceBusca(ofertas, cat.mercados));
    if (ativo) {
      const t = setTimeout(montar, 0);
      return () => clearTimeout(t);
    }
    const ric = window as ComIdle;
    if (ric.requestIdleCallback) {
      const id = ric.requestIdleCallback(montar, { timeout: 4000 });
      return () => ric.cancelIdleCallback?.(id);
    }
    const t = setTimeout(montar, 1500);
    return () => clearTimeout(t);
  }, [ativo, ofertas, cat.mercados]);

  const indiceAtual = indice && indice.ofertas === ofertas ? indice : null;
  const sugestoes = useMemo(
    () => (ativo && indiceAtual && qAtrasado.trim() ? sugerirBusca(indiceAtual, qAtrasado, 8, filtro) : []),
    [ativo, indiceAtual, qAtrasado, filtro],
  );
  return { sugestoes: q.trim() ? sugestoes : [], carregando: ativo && !!q.trim() && !indiceAtual };
}
