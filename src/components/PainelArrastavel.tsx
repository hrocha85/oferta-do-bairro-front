import { Box } from '@mui/material';
import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { decidirAberto, ehArrasteVertical, limitar } from './painelArrastar';

interface Props {
  aberto: boolean;
  onAbertoChange: (aberto: boolean) => void;
  /** Sempre visível, logo abaixo da alça (ex.: carrossel de lojas). */
  topo?: ReactNode;
  /** Só aparece com o painel aberto. */
  children: ReactNode;
  /** Altura (px) que o painel ocupa de baixo para cima no estado atual; o mapa usa para não cobrir pinos. */
  onAlturaVisivel?: (px: number) => void;
}

const TRANSICAO = 'transform 240ms cubic-bezier(.2,.8,.2,1)';

/**
 * Painel inferior do mapa (celular). Dois estados: aberto e recolhido (só alça + topo).
 * Arrastar para baixo recolhe, para cima abre, e tocar na alça alterna. Funciona com toque e mouse
 * (Pointer Events); o arraste só começa depois de um movimento vertical, então toques e a rolagem
 * horizontal do carrossel continuam normais.
 */
export function PainelArrastavel({ aberto, onAbertoChange, topo, children, onAlturaVisivel }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const cabecalho = useRef<HTMLDivElement>(null);
  const medidas = useRef({ h: 0, p: 0 });
  const arraste = useRef<{ id: number; x0: number; y0: number; off0: number; ativo: boolean; naAlca: boolean; amostras: { t: number; y: number }[] } | null>(null);
  const arrastou = useRef(false);
  const alcaRef = useRef<HTMLButtonElement>(null);
  const abertoRef = useRef(aberto);
  abertoRef.current = aberto;
  const onAlturaRef = useRef(onAlturaVisivel);
  onAlturaRef.current = onAlturaVisivel;

  const maximo = () => Math.max(0, medidas.current.h - medidas.current.p);

  const aplicar = useCallback((offset: number, animar: boolean) => {
    const el = raiz.current;
    if (!el) return;
    el.style.transition = animar ? TRANSICAO : 'none';
    el.style.transform = `translateY(${offset}px)`;
  }, []);

  const medirEAplicar = useCallback((animar: boolean) => {
    const el = raiz.current;
    const cab = cabecalho.current;
    if (!el || !cab) return;
    medidas.current = { h: el.offsetHeight, p: cab.offsetHeight };
    if (!arraste.current?.ativo) aplicar(abertoRef.current ? 0 : maximo(), animar);
    el.style.visibility = 'visible';
    onAlturaRef.current?.(abertoRef.current ? medidas.current.h : medidas.current.p);
  }, [aplicar]);

  const primeira = useRef(true);
  useLayoutEffect(() => {
    medirEAplicar(!primeira.current);
    primeira.current = false;
  }, [aberto, medirEAplicar]);

  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => medirEAplicar(false));
    if (raiz.current) ro.observe(raiz.current);
    if (cabecalho.current) ro.observe(cabecalho.current);
    return () => ro.disconnect();
  }, [medirEAplicar]);

  const deslocamentoAtual = () => {
    const m = new DOMMatrixReadOnly(getComputedStyle(raiz.current!).transform === 'none' ? undefined : getComputedStyle(raiz.current!).transform);
    return m.m42;
  };

  const terminar = (ev: PointerEvent, cancelado: boolean) => {
    const a = arraste.current;
    if (!a || a.id !== ev.pointerId) return;
    arraste.current = null;
    limparOuvintes.current?.();
    if (!a.ativo) {
      // toque na alça: alterna aqui (e não no click), porque o navegador pode suprimir o click logo depois de um arraste
      if (a.naAlca && !cancelado) onAbertoChange(!abertoRef.current);
      return;
    }
    const am = a.amostras;
    const ini = am[0];
    const fim = am[am.length - 1];
    const v = fim.t > ini.t ? (fim.y - ini.y) / (fim.t - ini.t) : 0;
    const off = deslocamentoAtual();
    const novo = cancelado ? abertoRef.current : decidirAberto({ deslocamento: off, maximo: maximo(), velocidade: v });
    aplicar(novo ? 0 : maximo(), true);
    onAlturaRef.current?.(novo ? medidas.current.h : medidas.current.p);
    if (novo !== abertoRef.current) onAbertoChange(novo);
    // um eventual click gerado ao soltar não pode alternar o painel de novo
    setTimeout(() => { arrastou.current = false; }, 0);
  };

  const mover = (ev: PointerEvent) => {
    const a = arraste.current;
    if (!a || a.id !== ev.pointerId) return;
    const dx = ev.clientX - a.x0;
    const dy = ev.clientY - a.y0;
    if (!a.ativo) {
      if (!ehArrasteVertical(dx, dy)) return;
      a.ativo = true;
      arrastou.current = true;
    }
    ev.preventDefault();
    aplicar(limitar(a.off0 + dy, 0, maximo()), false);
    a.amostras.push({ t: performance.now(), y: ev.clientY });
    if (a.amostras.length > 6) a.amostras.shift();
  };

  // Os ouvintes de mover/soltar ficam na janela: com o mouse o ponteiro sai do painel durante o arraste
  // (sem usar setPointerCapture, que redirecionaria o click dos botões do card).
  const limparOuvintes = useRef<(() => void) | null>(null);
  useEffect(() => () => limparOuvintes.current?.(), []);

  const aoPressionar = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    limparOuvintes.current?.();
    arrastou.current = false;
    arraste.current = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, off0: deslocamentoAtual(), ativo: false, naAlca: !!alcaRef.current?.contains(ev.target as Node), amostras: [{ t: performance.now(), y: ev.clientY }] };
    const up = (e: PointerEvent) => terminar(e, false);
    const cancel = (e: PointerEvent) => terminar(e, true);
    window.addEventListener('pointermove', mover, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    limparOuvintes.current = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      limparOuvintes.current = null;
    };
  };

  // click sem ponteiro (detail 0) = teclado (Enter/Espaço); toques e cliques do mouse já são tratados em terminar()
  const alternar = (ev: MouseEvent<HTMLButtonElement>) => {
    if (ev.detail !== 0 || arrastou.current) return;
    onAbertoChange(!abertoRef.current);
  };

  const aoTeclar = (ev: KeyboardEvent<HTMLButtonElement>) => {
    if (ev.key === 'ArrowUp') { ev.preventDefault(); onAbertoChange(true); }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); onAbertoChange(false); }
  };

  return (
    <Box
      ref={raiz}
      data-testid="painel-mapa"
      data-estado={aberto ? 'aberto' : 'recolhido'}
      onPointerDown={aoPressionar}
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 6,
        visibility: 'hidden',
        background: 'linear-gradient(180deg, var(--paper), #f4efe2)',
        borderRadius: '24px 24px 0 0',
        boxShadow: '0 -1px 0 #fff inset, 0 -6px 20px rgba(13,42,92,.22)',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        willChange: 'transform',
      }}
    >
      <Box ref={cabecalho} sx={{ pb: '8px' }}>
        <Box
          component="button"
          type="button"
          ref={alcaRef}
          data-testid="alca-painel"
          aria-label={aberto ? 'Recolher painel de lojas' : 'Abrir painel de lojas'}
          aria-expanded={aberto}
          onClick={alternar}
          onKeyDown={aoTeclar}
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: 28, p: 0, border: 0, bgcolor: 'transparent', cursor: 'grab', touchAction: 'none', '&:active': { cursor: 'grabbing' } }}
        >
          <Box component="span" sx={{ width: 56, height: 6, borderRadius: 3, bgcolor: '#C9D0DA', display: 'block' }} />
        </Box>
        {topo}
      </Box>
      <Box inert={!aberto} aria-hidden={!aberto} sx={{ px: '16px', pb: '14px', pt: '2px' }}>
        {children}
      </Box>
    </Box>
  );
}
