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

/**
 * Gestos de puxar para atualizar no contêiner rolável principal (`main`).
 * Só dispara no topo da rolagem; suporte a toque e ponteiro.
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

  useEffect(() => {
    if (!habilitado) return undefined;
    const el = scrollRef?.current;
    if (!el) return undefined;
    const reduzido = prefereMovimentoReduzido();

    const noTopo = () => el.scrollTop <= 0;

    const reset = () => {
      ativo.current = false;
      puxada.current = 0;
      pointerId.current = null;
      setOffset(0);
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (atualizando || !noTopo()) return;
      const alvo = ev.target as HTMLElement | null;
      if (alvo?.closest?.('[data-lista-fly-chip], .lista-fly-chip')) return;
      if (ev.pointerType === 'mouse' && ev.buttons !== 1) return;
      try {
        el.setPointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
      pointerId.current = ev.pointerId;
      startY.current = ev.clientY;
      startX.current = ev.clientX;
      startScroll.current = el.scrollTop;
      ativo.current = true;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!ativo.current || pointerId.current !== ev.pointerId) return;
      if (!noTopo() && startScroll.current > 0) {
        reset();
        return;
      }
      const dy = ev.clientY - startY.current;
      const dx = Math.abs(ev.clientX - startX.current);
      if (dy <= 0) {
        puxada.current = 0;
        setOffset(0);
        return;
      }
      if (dy > dx && dy > 8 && ev.cancelable) ev.preventDefault();
      const dist = Math.min(PUXADA_MAX, dy * (reduzido ? 0.35 : 0.45));
      puxada.current = dist;
      setOffset(dist);
    };

    const onPointerEnd = async (ev: PointerEvent) => {
      if (!ativo.current || pointerId.current !== ev.pointerId) return;
      const disparar = puxada.current >= LIMIAR_PX;
      reset();
      if (disparar) await atualizarManualmente();
      try {
        el.releasePointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
    };

    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointermove', onPointerMove, { passive: false });
    el.addEventListener('pointerup', onPointerEnd);
    el.addEventListener('pointercancel', onPointerEnd);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerEnd);
      el.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [habilitado, scrollRef, atualizando, atualizarManualmente]);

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