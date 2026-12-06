import { Box } from '@mui/material';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  calcularProgressoSwipe,
  decidirAcaoSwipe,
  decidirEixoSwipe,
  type DirecaoSwipe,
} from '../data/deslizarOferta';
import { c, fonts, sh } from '../theme';
import { Icon } from './ui';

const SAIDA_DURACAO_MS = 210;

function prefereMovimentoReduzido(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface CartaoOfertaDeslizavelProps {
  children: ReactNode;
  /** Chamado ao deslizar para a direita. Retorne `false` para cancelar a saída (ex.: login necessário). */
  onDeslizarDireita: (cardOrigem: HTMLElement | null) => boolean | void;
  /** Chamado ao deslizar para a esquerda (ocultar). */
  onDeslizarEsquerda: () => void;
  /** Se true, o card voa para fora também ao deslizar para a direita (ex.: Modo rápido). */
  sairAoDireita?: boolean;
  /** Mostra fundo colorido atrás do card (bom na grade da Home; em pilha pode ficar desligado). */
  mostrarFundo?: boolean;
  desabilitado?: boolean;
}

/**
 * Wrapper de deslize estilo Tinder para cards de oferta.
 * - Direita: dica verde "Adicionar"
 * - Esquerda: dica cinza "Ocultar"
 * - Respeita rolagem vertical, cliques/botões internos e `prefers-reduced-motion`.
 */
export function CartaoOfertaDeslizavel({
  children,
  onDeslizarDireita,
  onDeslizarEsquerda,
  sairAoDireita = false,
  mostrarFundo = true,
  desabilitado = false,
}: CartaoOfertaDeslizavelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [dx, setDx] = useState(0);
  const [larguraCard, setLarguraCard] = useState(320);
  const [arrastando, setArrastando] = useState(false);
  const [saindo, setSaindo] = useState<DirecaoSwipe | null>(null);

  const pointerId = useRef<number | null>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const velocidade = useRef(0);
  const dxAtual = useRef(0);
  const eixoHorizontal = useRef(false);
  const suprimirProximoClique = useRef(false);
  const timerSaida = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerClique = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerSaida.current) clearTimeout(timerSaida.current);
      if (timerClique.current) clearTimeout(timerClique.current);
    },
    [],
  );

  const reduzido = prefereMovimentoReduzido();

  const atualizarDx = (valor: number) => {
    dxAtual.current = valor;
    setDx(valor);
  };

  const limparSuprimirCliqueDepois = () => {
    if (timerClique.current) clearTimeout(timerClique.current);
    timerClique.current = setTimeout(() => {
      suprimirProximoClique.current = false;
      timerClique.current = null;
    }, 320);
  };

  const dispararSaida = (direcao: DirecaoSwipe, callback: () => void) => {
    if (reduzido) {
      atualizarDx(0);
      callback();
      return;
    }
    const largura = containerRef.current?.offsetWidth ?? 320;
    setSaindo(direcao);
    atualizarDx(direcao === 'direita' ? largura + 96 : -(largura + 96));
    if (timerSaida.current) clearTimeout(timerSaida.current);
    timerSaida.current = setTimeout(() => {
      timerSaida.current = null;
      setSaindo(null);
      atualizarDx(0);
      callback();
    }, SAIDA_DURACAO_MS);
  };

  const onPointerDown = (ev: React.PointerEvent) => {
    if (desabilitado || saindo) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const alvo = ev.target as HTMLElement | null;
    if (alvo?.closest('input,textarea,select')) return;

    pointerId.current = ev.pointerId;
    setLarguraCard(containerRef.current?.offsetWidth || 320);
    startX.current = ev.clientX;
    startY.current = ev.clientY;
    lastX.current = ev.clientX;
    lastTime.current = performance.now();
    velocidade.current = 0;
    eixoHorizontal.current = false;
    suprimirProximoClique.current = false;
  };

  const onPointerMove = (ev: React.PointerEvent) => {
    if (desabilitado || saindo || pointerId.current !== ev.pointerId) return;
    if (ev.pointerType === 'mouse' && ev.buttons !== 1) {
      pointerId.current = null;
      eixoHorizontal.current = false;
      setArrastando(false);
      atualizarDx(0);
      return;
    }

    const deltaX = ev.clientX - startX.current;
    const deltaY = ev.clientY - startY.current;

    if (!eixoHorizontal.current) {
      const eixo = decidirEixoSwipe(deltaX, deltaY);
      if (eixo === 'aguardar') return;
      if (eixo === 'vertical') {
        pointerId.current = null;
        setArrastando(false);
        return;
      }
      eixoHorizontal.current = true;
      setArrastando(true);
      try {
        ev.currentTarget.setPointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
    }

    if (ev.cancelable) ev.preventDefault();
    const agora = performance.now();
    const dt = agora - lastTime.current;
    if (dt > 0) {
      const vInst = (ev.clientX - lastX.current) / dt;
      velocidade.current = velocidade.current * 0.35 + vInst * 0.65;
      lastX.current = ev.clientX;
      lastTime.current = agora;
    }
    atualizarDx(deltaX);
  };

  const finalizarPonteiro = (ev: React.PointerEvent, cancelado: boolean) => {
    if (pointerId.current !== ev.pointerId) return;
    pointerId.current = null;

    if (!eixoHorizontal.current) {
      setArrastando(false);
      return;
    }

    eixoHorizontal.current = false;
    suprimirProximoClique.current = true;
    limparSuprimirCliqueDepois();
    setArrastando(false);

    if (cancelado) {
      atualizarDx(0);
      return;
    }

    const largura = containerRef.current?.offsetWidth ?? 320;
    const acao = decidirAcaoSwipe({
      dx: dxAtual.current,
      largura,
      velocidadePxMs: velocidade.current,
    });

    if (acao === 'direita') {
      const cardOrigem =
        (cardRef.current?.querySelector('[data-lista-card-origem]') as HTMLElement | null) ??
        cardRef.current;
      if (sairAoDireita) {
        const aceito = onDeslizarDireita(cardOrigem);
        if (aceito === false) {
          atualizarDx(0);
        } else {
          dispararSaida('direita', () => {});
        }
      } else {
        onDeslizarDireita(cardOrigem);
        atualizarDx(0);
      }
      return;
    }

    if (acao === 'esquerda') {
      dispararSaida('esquerda', onDeslizarEsquerda);
      return;
    }

    atualizarDx(0);
  };

  const onClickCapture = (ev: React.MouseEvent) => {
    if (!suprimirProximoClique.current) return;
    suprimirProximoClique.current = false;
    ev.preventDefault();
    ev.stopPropagation();
  };

  const { direcao, progresso, rotacaoDeg } = calcularProgressoSwipe(dx, larguraCard, reduzido);
  const mostrarDica = progresso > 0.06;

  const transicao =
    arrastando || reduzido
      ? 'none'
      : saindo
        ? `transform ${SAIDA_DURACAO_MS}ms ease-in, opacity ${SAIDA_DURACAO_MS}ms ease-in`
        : 'transform 340ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease-out';

  return (
    <Box
      ref={containerRef}
      data-oferta-swipe-wrapper=""
      sx={{
        position: 'relative',
        minWidth: 0,
        maxWidth: '100%',
        borderRadius: '16px',
        touchAction: 'pan-y',
        userSelect: arrastando ? 'none' : undefined,
      }}
    >
      {/* Fundo de dica revelado ao arrastar */}
      {mostrarFundo && direcao && (
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: direcao === 'direita' ? 'flex-start' : 'flex-end',
            px: '20px',
            pointerEvents: 'none',
            bgcolor: direcao === 'direita' ? c.verde : c.muted,
            opacity: Math.min(1, 0.25 + progresso * 0.75),
            transition: arrastando || reduzido ? 'none' : 'opacity .2s ease-out',
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: c.branco,
              fontFamily: fonts.title,
              fontWeight: 800,
              fontSize: 17,
              letterSpacing: '0.2px',
              transform: reduzido ? 'none' : `scale(${0.92 + progresso * 0.14})`,
            }}
          >
            <Icon name={direcao === 'direita' ? 'check' : 'x'} size={20} color={c.branco} />
            <span>{direcao === 'direita' ? 'Adicionar' : 'Ocultar'}</span>
          </Box>
        </Box>
      )}

      {/* Camada móvel do card */}
      <Box
        ref={cardRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(ev) => finalizarPonteiro(ev, false)}
        onPointerCancel={(ev) => finalizarPonteiro(ev, true)}
        onClickCapture={onClickCapture}
        onDragStart={(ev) => ev.preventDefault()}
        sx={{
          position: 'relative',
          zIndex: 1,
          minWidth: 0,
          maxWidth: '100%',
          transform:
            dx === 0 && !saindo
              ? 'translate3d(0, 0, 0)'
              : `translate3d(${dx}px, 0, 0) rotate(${rotacaoDeg}deg)`,
          opacity: saindo ? 0 : 1,
          transition: transicao,
          willChange: arrastando || saindo ? 'transform, opacity' : 'auto',
          cursor: arrastando ? 'grabbing' : undefined,
        }}
      >
        {children}

        {/* Selo flutuante de feedback sobre o card */}
        {mostrarDica && direcao && (
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              top: 10,
              ...(direcao === 'direita' ? { left: 10 } : { right: 10 }),
              zIndex: 5,
              pointerEvents: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              px: '10px',
              py: '4px',
              borderRadius: '99px',
              bgcolor: direcao === 'direita' ? c.verde : c.grafite,
              color: c.branco,
              fontFamily: fonts.title,
              fontWeight: 800,
              fontSize: 13.5,
              letterSpacing: '0.3px',
              boxShadow: sh.raised,
              opacity: Math.min(1, 0.35 + progresso * 0.65),
              transform: reduzido
                ? 'none'
                : `rotate(${direcao === 'direita' ? -6 : 6}deg) scale(${0.92 + progresso * 0.12})`,
            }}
          >
            <Icon name={direcao === 'direita' ? 'check' : 'x'} size={15} color={c.branco} />
            <span>{direcao === 'direita' ? 'Adicionar' : 'Ocultar'}</span>
          </Box>
        )}
      </Box>
    </Box>
  );
}
