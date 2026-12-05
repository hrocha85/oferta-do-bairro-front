import { Box, ButtonBase } from '@mui/material';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { c, fonts } from '../theme';

const ACAO_LARGURA = 92;
const LIMIAR_ABRIR = 36;
const LONG_PRESS_MS = 520;

function prefereMovimentoReduzido(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function IconeLixeira({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function LinhaListaDeslizavel({
  children,
  onExcluir,
  desabilitarDeslize,
}: {
  children: ReactNode;
  onExcluir: () => void;
  /** Em viewports largas o botão de lixeira basta; deslize opcional. */
  desabilitarDeslize?: boolean;
}) {
  const [offset, setOffset] = useState(0);
  const offsetAtual = useRef(0);
  const [arrastando, setArrastando] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const pointerId = useRef<number | null>(null);
  const eixoHorizontal = useRef(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduzido = prefereMovimentoReduzido();

  const limparLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const aplicarOffset = useCallback((v: number) => {
    offsetAtual.current = v;
    setOffset(v);
  }, []);

  const fechar = useCallback(() => aplicarOffset(0), [aplicarOffset]);

  const confirmarExclusao = useCallback(() => {
    limparLongPress();
    fechar();
    onExcluir();
  }, [fechar, onExcluir]);

  useEffect(() => () => limparLongPress(), []);

  const onPointerDown = (ev: React.PointerEvent) => {
    if (desabilitarDeslize) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const alvo = ev.target as HTMLElement;
    if (alvo.closest('button,[role="checkbox"],a,input,textarea')) return;

    pointerId.current = ev.pointerId;
    startX.current = ev.clientX;
    startY.current = ev.clientY;
    eixoHorizontal.current = false;
    setArrastando(true);
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      /* ignore */
    }

    limparLongPress();
    longPressTimer.current = setTimeout(() => {
      longPressTimer.current = null;
      confirmarExclusao();
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (ev: React.PointerEvent) => {
    if (desabilitarDeslize || pointerId.current !== ev.pointerId) return;
    const dx = ev.clientX - startX.current;
    const dy = ev.clientY - startY.current;

    if (!eixoHorizontal.current) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        limparLongPress();
        pointerId.current = null;
        setArrastando(false);
        return;
      }
      eixoHorizontal.current = true;
      limparLongPress();
    }

    if (!eixoHorizontal.current) return;
    if (ev.cancelable) ev.preventDefault();
    const largura = ref.current?.offsetWidth ?? 320;
    const max = Math.max(ACAO_LARGURA, largura * 0.85);
    const prox = Math.max(0, Math.min(max, -dx));
    aplicarOffset(prox);
  };

  const onPointerUp = (ev: React.PointerEvent) => {
    limparLongPress();
    if (pointerId.current !== ev.pointerId) return;
    pointerId.current = null;
    setArrastando(false);

    if (!eixoHorizontal.current) {
      return;
    }
    eixoHorizontal.current = false;

    const largura = ref.current?.offsetWidth ?? 320;
    const atual = offsetAtual.current;
    if (atual >= largura * 0.52) {
      confirmarExclusao();
      return;
    }
    if (atual >= LIMIAR_ABRIR) {
      aplicarOffset(ACAO_LARGURA);
      return;
    }
    fechar();
  };

  const onPointerCancel = () => {
    limparLongPress();
    pointerId.current = null;
    setArrastando(false);
    eixoHorizontal.current = false;
    fechar();
  };

  const transicao = arrastando || reduzido ? 'none' : 'transform .22s ease-out';

  return (
    <Box ref={ref} sx={{ position: 'relative', overflow: 'hidden', height: 48, touchAction: 'pan-y' }}>
      <ButtonBase
        data-lista-excluir-revelado=""
        onClick={confirmarExclusao}
        aria-label="Excluir item"
        sx={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: ACAO_LARGURA,
          borderRadius: 0,
          flexDirection: 'column',
          gap: '2px',
          color: '#fff',
          bgcolor: c.vermelho,
          fontFamily: fonts.body,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '.3px',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25)',
        }}
      >
        <IconeLixeira size={20} />
        Excluir
      </ButtonBase>

      <Box
        data-lista-swipe-row=""
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        sx={{
          position: 'relative',
          zIndex: 1,
          height: '100%',
          transform: `translateX(${-offset}px)`,
          transition: transicao,
          bgcolor: '#fffdf4',
          boxShadow: offset > 0 ? '2px 0 8px rgba(13,42,92,.08)' : 'none',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export function BotaoExcluirItemLista({ onClick }: { onClick: () => void }) {
  return (
    <ButtonBase
      data-lista-excluir-icone=""
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
      aria-label="Excluir item"
      sx={{
        width: 40,
        height: 40,
        borderRadius: '10px',
        flex: 'none',
        color: c.vermelho,
        opacity: 0.72,
        transition: 'opacity .12s, background .12s',
        '&:hover': { opacity: 1, bgcolor: 'rgba(200,50,31,.08)' },
        display: { xs: 'none', sm: 'grid' },
        placeItems: 'center',
      }}
    >
      <IconeLixeira size={18} />
    </ButtonBase>
  );
}