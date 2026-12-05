import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

function elementoVisivelNaViewport(el: HTMLElement): boolean {
  if (typeof window === 'undefined' || !el.isConnected) return false;
  const estilo = window.getComputedStyle(el);
  if (
    estilo.display === 'none' ||
    estilo.visibility === 'hidden' ||
    estilo.visibility === 'collapse'
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  return rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
}

export function obterAlvoNavegacaoLista(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const candidatos = document.querySelectorAll<HTMLElement>('[data-lista-nav-target]');
  for (const el of candidatos) {
    if (elementoVisivelNaViewport(el)) return el;
  }
  return null;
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
  alvoListaPulsando: HTMLElement | null;
  seqBounceLista: number;
  seqPopBotao: number;
  celebrarAdicaoLista: (opts: CelebrarOpts) => void;
}

const Ctx = createContext<ListaAnimacaoCtx | null>(null);

export function useListaAnimacao() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useListaAnimacao fora do ListaAnimacaoProvider');
  return v;
}

export function ListaAnimacaoProvider({ children }: { children: ReactNode }) {
  const [navListaPulsando, setNavListaPulsando] = useState(false);
  const [alvoListaPulsando, setAlvoListaPulsando] = useState<HTMLElement | null>(null);
  const [seqBounceLista, setSeqBounceLista] = useState(0);
  const [seqPopBotao, setSeqPopBotao] = useState(0);
  const bounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
    };
  }, []);

  const dispararBounceLista = useCallback((alvoPreferido?: HTMLElement | null) => {
    const alvoVisivel =
      alvoPreferido && elementoVisivelNaViewport(alvoPreferido)
        ? alvoPreferido
        : obterAlvoNavegacaoLista();
    if (!alvoVisivel) {
      setNavListaPulsando(false);
      setAlvoListaPulsando(null);
      return;
    }

    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current);
    }

    setAlvoListaPulsando(alvoVisivel);
    setNavListaPulsando(true);
    setSeqBounceLista((s) => s + 1);
    bounceTimerRef.current = window.setTimeout(() => {
      setNavListaPulsando(false);
      setAlvoListaPulsando(null);
      bounceTimerRef.current = null;
    }, 450);
  }, []);

  const celebrarAdicaoLista = useCallback(
    ({ origem, cardOrigem, aoAdicionar }: CelebrarOpts) => {
      registrarItemAdicionadoNaLista();
      aoAdicionar?.();

      if (prefereMovimentoReduzido()) {
        setSeqPopBotao((s) => s + 1);
        dispararBounceLista();
        return;
      }

      vibrarLeve();
      setSeqPopBotao((s) => s + 1);

      const alvo = obterAlvoNavegacaoLista();
      if (!alvo) {
        return;
      }

      const card = resolverCardOrigem(origem, cardOrigem);
      if (!card) {
        dispararBounceLista(alvo);
        return;
      }

      animarCardParaLista(card, alvo, () => dispararBounceLista(alvo));
    },
    [dispararBounceLista],
  );

  const valor = useMemo(
    () => ({
      navListaPulsando,
      alvoListaPulsando,
      seqBounceLista,
      seqPopBotao,
      celebrarAdicaoLista,
    }),
    [navListaPulsando, alvoListaPulsando, seqBounceLista, seqPopBotao, celebrarAdicaoLista],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}