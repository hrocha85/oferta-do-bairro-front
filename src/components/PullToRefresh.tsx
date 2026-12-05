import { Box, CircularProgress } from '@mui/material';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDadosAtualizacao } from '../data/DadosAtualizacaoContext';
import { c } from '../theme';
import { useScrollMainRef } from './ScrollMainContext';

const LIMIAR_PX = 72;
const PUXADA_MAX = 120;

function prefereMovimentoReduzido(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollTopDe(el: HTMLElement): number {
  if (el.scrollHeight > el.clientHeight + 1) return el.scrollTop;
  return window.scrollY || document.documentElement.scrollTop || 0;
}

/**
 * Gestos de puxar para atualizar no contêiner rolável principal (`main`).
 * Só dispara no topo da rolagem.
 *
 * No iPad/iOS Safari (aba do navegador, não PWA), `touch-action: pan-y` faz o
 * browser assumir o gesto vertical e disparar `pointercancel` cedo demais,
 * abortando o puxão. O toque usa touch events com preventDefault. No topo,
 * `touch-action` vira `pan-x` (WebKit/iOS não suportam `pan-up`; com `pan-x`
 * o browser não rouba o gesto vertical e as faixas horizontais ainda rolam).
 * O scroll da lista no primeiro gesto para cima é feito no JS. Ponteiro fica
 * só para mouse/caneta.
 */
export function PullToRefreshAtivo({ habilitado, children }: { habilitado?: boolean; children: ReactNode }) {
  const scrollRef = useScrollMainRef();
  const { atualizando, atualizarManualmente } = useDadosAtualizacao();
  const [offset, setOffset] = useState(0);
  const puxada = useRef(0);
  const ativo = useRef(false);
  const startY = useRef(0);
  const startX = useRef(0);
  const startScroll = useRef(0);
  const pointerId = useRef<number | null>(null);
  const atualizandoRef = useRef(atualizando);
  atualizandoRef.current = atualizando;
  const atualizarRef = useRef(atualizarManualmente);
  atualizarRef.current = atualizarManualmente;

  useEffect(() => {
    if (!habilitado) return undefined;
    const el = scrollRef?.current;
    if (!el) return undefined;
    const reduzido = prefereMovimentoReduzido();
    const touchActionAnterior = el.style.touchAction;

    const noTopo = () => scrollTopDe(el) <= 0;

    const atualizarTouchAction = () => {
      // pan-x no topo (não pan-up): Safari/WebKit não implementam pan-up e
      // caem em um valor inútil; pan-x é amplo e impede o pan vertical nativo.
      el.style.touchAction = noTopo() ? 'pan-x' : 'pan-y';
    };
    atualizarTouchAction();

    const reset = () => {
      ativo.current = false;
      puxada.current = 0;
      pointerId.current = null;
      setOffset(0);
    };

    const comecar = (x: number, y: number, alvo: EventTarget | null) => {
      if (atualizandoRef.current || !noTopo()) return false;
      const node = alvo as HTMLElement | null;
      if (node?.closest?.('[data-lista-fly-chip], .lista-fly-chip')) return false;
      startY.current = y;
      startX.current = x;
      startScroll.current = scrollTopDe(el);
      ativo.current = true;
      return true;
    };

    const mover = (x: number, y: number, ev: { cancelable: boolean; preventDefault: () => void }) => {
      if (!ativo.current) return;
      const dy = y - startY.current;
      const dx = Math.abs(x - startX.current);
      if (dy < 0) {
        // Dedo para cima: com touch-action pan-x no topo o browser não rola,
        // então o JS avança a lista.
        if (dx > Math.abs(dy)) return;
        if (ev.cancelable) ev.preventDefault();
        puxada.current = 0;
        setOffset(0);
        el.scrollTop = startScroll.current - dy;
        if (el.scrollTop > 0) el.style.touchAction = 'pan-y';
        return;
      }
      if (!noTopo() && startScroll.current > 0) {
        reset();
        return;
      }
      if (dy === 0) {
        puxada.current = 0;
        setOffset(0);
        return;
      }
      // preventDefault desde o primeiro pixel para baixo: no iOS, esperar
      // alguns pixels deixa o Safari assumir o gesto e ignorar o preventDefault.
      if (dy >= dx && ev.cancelable) ev.preventDefault();
      const dist = Math.min(PUXADA_MAX, dy * (reduzido ? 0.35 : 0.45));
      puxada.current = dist;
      setOffset(dist);
    };

    const terminar = async () => {
      if (!ativo.current) return;
      const disparar = puxada.current >= LIMIAR_PX;
      reset();
      if (disparar) await atualizarRef.current();
    };

    const onTouchStart = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (!t) return;
      comecar(t.clientX, t.clientY, ev.target);
    };

    const onTouchMove = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (!t) return;
      mover(t.clientX, t.clientY, ev);
    };

    const onTouchEnd = () => {
      void terminar();
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      if (ev.pointerType === 'mouse' && ev.buttons !== 1) return;
      if (!comecar(ev.clientX, ev.clientY, ev.target)) return;
      try {
        el.setPointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
      pointerId.current = ev.pointerId;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      if (!ativo.current || pointerId.current !== ev.pointerId) return;
      mover(ev.clientX, ev.clientY, ev);
    };

    const onPointerEnd = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      if (!ativo.current || pointerId.current !== ev.pointerId) return;
      void terminar();
      try {
        el.releasePointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
    };

    el.addEventListener('scroll', atualizarTouchAction, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointermove', onPointerMove, { passive: false });
    el.addEventListener('pointerup', onPointerEnd);
    el.addEventListener('pointercancel', onPointerEnd);
    return () => {
      el.style.touchAction = touchActionAnterior;
      el.removeEventListener('scroll', atualizarTouchAction);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerEnd);
      el.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [habilitado, scrollRef]);

  useEffect(() => {
    if (!atualizando) setOffset(0);
  }, [atualizando]);

  const mostraIndicador = habilitado && (offset > 0 || atualizando);
  const progresso = atualizando ? 1 : Math.min(1, offset / LIMIAR_PX);

  return (
    <>
      {mostraIndicador && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            zIndex: 5,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
            transform: `translateY(${atualizando ? 8 : Math.max(0, offset - 28)}px)`,
            opacity: atualizando ? 1 : Math.min(1, offset / 40),
            transition: atualizando ? 'opacity .15s' : 'none',
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              bgcolor: c.branco,
              boxShadow: '0 2px 8px rgba(0,0,0,.12)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <CircularProgress
              size={22}
              variant={atualizando ? 'indeterminate' : 'determinate'}
              value={progresso * 100}
              thickness={5}
              sx={{ color: c.azul }}
            />
          </Box>
        </Box>
      )}
      {children}
    </>
  );
}
