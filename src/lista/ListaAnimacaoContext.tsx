import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { registrarItemAdicionadoNaLista } from '../data/compartilharApp';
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

type CelebrarOpts = {
  nomeProduto: string;
  origem?: HTMLElement | null;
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

export function ListaAnimacaoProvider({ children }: { children: ReactNode }) {
  const [navListaPulsando, setNavListaPulsando] = useState(false);
  const [seqPopBotao, setSeqPopBotao] = useState(0);
  const [chipVoo, setChipVoo] = useState<{ id: number; label: string; style: Record<string, string> } | null>(null);

  const celebrarAdicaoLista = useCallback(({ nomeProduto, origem, aoAdicionar }: CelebrarOpts) => {
    registrarItemAdicionadoNaLista();
    aoAdicionar?.();

    if (prefereMovimentoReduzido()) return;

    vibrarLeve();
    setSeqPopBotao((s) => s + 1);

    const alvo = obterAlvoNavegacaoLista();
    const from = origem?.getBoundingClientRect();
    const to = alvo?.getBoundingClientRect();
    if (!from || !to) return;

    const id = Date.now();
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    const tx = to.left + to.width / 2;
    const ty = to.top + to.height / 2;

    setChipVoo({
      id,
      label: nomeProduto,
      style: {
        left: `${fx}px`,
        top: `${fy}px`,
      },
    });

    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-lista-fly-chip="${id}"]`) as HTMLElement | null;
      if (!el) return;
      const dx = tx - fx;
      const dy = ty - fy;
      el.animate(
        [
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
          { opacity: 0.9, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.72)` },
        ],
        { duration: 520, easing: 'cubic-bezier(0.22, 0.9, 0.28, 1)', fill: 'forwards' },
      ).onfinish = () => setChipVoo((c) => (c?.id === id ? null : c));
    });

    setNavListaPulsando(true);
    window.setTimeout(() => setNavListaPulsando(false), 450);
  }, []);

  const valor = useMemo(
    () => ({ navListaPulsando, seqPopBotao, celebrarAdicaoLista }),
    [navListaPulsando, seqPopBotao, celebrarAdicaoLista],
  );

  return (
    <Ctx.Provider value={valor}>
      {children}
      {chipVoo &&
        createPortal(
          <span
            data-lista-fly-chip={chipVoo.id}
            className="lista-fly-chip"
            style={chipVoo.style}
          >
            {chipVoo.label}
          </span>,
          document.body,
        )}
    </Ctx.Provider>
  );
}