import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { registrarItemAdicionadoNaLista } from '../data/compartilharApp';
import { animarCardParaLista } from './animarCardParaLista';
import './listaAnimacao.css';

function prefereMovimentoReduzido(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function vibrarLeve() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
  } catch {
    /* ignorar */
  }
}

export function obterAlvoNavegacaoLista(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector('[data-lista-nav-target]');
}

export const ATRIBUTO_CARD_LISTA = 'data-lista-card-origem';

function resolverCardOrigem(origem?: HTMLElement | null, cardOrigem?: HTMLElement | null): HTMLElement | null {
  if (cardOrigem) return cardOrigem;
  if (origem) return origem.closest(`[${ATRIBUTO_CARD_LISTA}]`) as HTMLElement | null;
  return null;
}

type CelebrarOpts = {
  nomeProduto: string;
  origem?: HTMLElement | null;
  cardOrigem?: HTMLElement | null;
  /** Chamado após registrar adição (ex.: tentar convite de compartilhar). */
  aoAdicionar?: () => void;
};

interface ListaAnimacaoCtx {
  navListaPulsando: boolean;
  seqPopBotao: number;
  celebrarAdicaoLista: (opts: CelebrarOpts) => void;
}

const Ctx = createContext<ListaAnimacaoCtx | null>(null);

export function useListaAnimacao() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useListaAnimacao fora do ListaAnimacaoProvider');
  return v;
}

function dispararBounceLista(setNavListaPulsando: (v: boolean) => void) {
  setNavListaPulsando(true);
  window.setTimeout(() => setNavListaPulsando(false), 450);
}

export function ListaAnimacaoProvider({ children }: { children: ReactNode }) {
  const [navListaPulsando, setNavListaPulsando] = useState(false);
  const [seqPopBotao, setSeqPopBotao] = useState(0);

  const celebrarAdicaoLista = useCallback(
    ({ origem, cardOrigem, aoAdicionar }: CelebrarOpts) => {
      registrarItemAdicionadoNaLista();
      aoAdicionar?.();

      if (prefereMovimentoReduzido()) {
        setSeqPopBotao((s) => s + 1);
        dispararBounceLista(setNavListaPulsando);
        return;
      }

      vibrarLeve();
      setSeqPopBotao((s) => s + 1);

      const alvo = obterAlvoNavegacaoLista();
      const card = resolverCardOrigem(origem, cardOrigem);
      if (!alvo || !card) {
        dispararBounceLista(setNavListaPulsando);
        return;
      }

      animarCardParaLista(card, alvo, () => dispararBounceLista(setNavListaPulsando));
    },
    [],
  );

  const valor = useMemo(
    () => ({ navListaPulsando, seqPopBotao, celebrarAdicaoLista }),
    [navListaPulsando, seqPopBotao, celebrarAdicaoLista],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}