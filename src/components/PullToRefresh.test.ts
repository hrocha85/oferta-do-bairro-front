import { describe, expect, it, vi } from 'vitest';
import { decidirCapturaPonteiro, LIMIAR_CAPTURA_PX, vincularPullToRefresh } from './PullToRefresh';

type Listener = (ev: unknown) => void;

function criarElementoFake() {
  const listeners = new Map<string, Set<Listener>>();
  const setPointerCapture = vi.fn();
  const releasePointerCapture = vi.fn();
  const el = {
    scrollTop: 0,
    scrollHeight: 1000,
    clientHeight: 500,
    style: { touchAction: '' },
    setPointerCapture,
    releasePointerCapture,
    addEventListener(tipo: string, fn: Listener) {
      let set = listeners.get(tipo);
      if (!set) {
        set = new Set();
        listeners.set(tipo, set);
      }
      set.add(fn);
    },
    removeEventListener(tipo: string, fn: Listener) {
      listeners.get(tipo)?.delete(fn);
    },
    disparar(tipo: string, ev: Record<string, unknown>) {
      for (const fn of listeners.get(tipo) ?? []) fn(ev);
    },
  };
  return el;
}

function pointerEv(overrides: Partial<PointerEvent> = {}) {
  return {
    pointerType: 'mouse',
    pointerId: 1,
    buttons: 1,
    clientX: 100,
    clientY: 100,
    target: null,
    cancelable: true,
    preventDefault: vi.fn(),
    ...overrides,
  };
}

describe('PullToRefresh', () => {
  it('decide captura apenas para puxão vertical para baixo além do limiar', () => {
    expect(decidirCapturaPonteiro(0, 0)).toBe('aguardar');
    expect(decidirCapturaPonteiro(2, LIMIAR_CAPTURA_PX)).toBe('aguardar');
    expect(decidirCapturaPonteiro(3, LIMIAR_CAPTURA_PX + 1)).toBe('capturar');
    expect(decidirCapturaPonteiro(LIMIAR_CAPTURA_PX + 2, LIMIAR_CAPTURA_PX + 1)).toBe('cancelar');
    expect(decidirCapturaPonteiro(LIMIAR_CAPTURA_PX + 1, 2)).toBe('cancelar');
    expect(decidirCapturaPonteiro(0, -(LIMIAR_CAPTURA_PX + 1))).toBe('cancelar');
  });

  it('nunca captura ponteiro em um clique simples de mouse ou com micro-movimento', () => {
    const el = criarElementoFake();
    const onAtualizar = vi.fn();
    const onOffset = vi.fn();
    const limpar = vincularPullToRefresh(el as unknown as HTMLElement, {
      isAtualizando: () => false,
      onAtualizar,
      onOffset,
    });

    el.disparar('pointerdown', pointerEv({ clientX: 50, clientY: 50 }));
    expect(el.setPointerCapture).not.toHaveBeenCalled();

    el.disparar('pointermove', pointerEv({ clientX: 51, clientY: 54 }));
    expect(el.setPointerCapture).not.toHaveBeenCalled();

    el.disparar('pointerup', pointerEv({ clientX: 51, clientY: 54, buttons: 0 }));
    expect(el.setPointerCapture).not.toHaveBeenCalled();
    expect(el.releasePointerCapture).not.toHaveBeenCalled();
    expect(onAtualizar).not.toHaveBeenCalled();
    expect(onOffset.mock.calls.every(([v]) => v === 0)).toBe(true);

    limpar();
  });

  it('não captura ponteiro em arrasto horizontal de mouse', () => {
    const el = criarElementoFake();
    const onAtualizar = vi.fn();
    const limpar = vincularPullToRefresh(el as unknown as HTMLElement, {
      isAtualizando: () => false,
      onAtualizar,
      onOffset: vi.fn(),
    });

    el.disparar('pointerdown', pointerEv({ clientX: 50, clientY: 50 }));
    el.disparar('pointermove', pointerEv({ clientX: 70, clientY: 60 }));
    el.disparar('pointermove', pointerEv({ clientX: 70, clientY: 220 }));
    el.disparar('pointerup', pointerEv({ clientX: 70, clientY: 220, buttons: 0 }));

    expect(el.setPointerCapture).not.toHaveBeenCalled();
    expect(el.releasePointerCapture).not.toHaveBeenCalled();
    expect(onAtualizar).not.toHaveBeenCalled();

    limpar();
  });

  it('captura mouse apenas após puxão vertical para baixo e dispara atualização ao soltar', async () => {
    const el = criarElementoFake();
    const onAtualizar = vi.fn().mockResolvedValue(undefined);
    const onOffset = vi.fn();
    const limpar = vincularPullToRefresh(el as unknown as HTMLElement, {
      isAtualizando: () => false,
      onAtualizar,
      onOffset,
    });

    el.disparar('pointerdown', pointerEv({ pointerId: 7, clientX: 100, clientY: 100 }));
    expect(el.setPointerCapture).not.toHaveBeenCalled();

    // Movimento pequeno ainda não captura
    el.disparar('pointermove', pointerEv({ pointerId: 7, clientX: 101, clientY: 106 }));
    expect(el.setPointerCapture).not.toHaveBeenCalled();

    // Ultrapassa o limiar com dy > dx: captura uma única vez
    el.disparar('pointermove', pointerEv({ pointerId: 7, clientX: 102, clientY: 112 }));
    expect(el.setPointerCapture).toHaveBeenCalledTimes(1);
    expect(el.setPointerCapture).toHaveBeenCalledWith(7);

    // Continua puxando além do limiar de atualização
    el.disparar('pointermove', pointerEv({ pointerId: 7, clientX: 102, clientY: 280 }));
    expect(el.setPointerCapture).toHaveBeenCalledTimes(1);
    expect(onOffset).toHaveBeenLastCalledWith(expect.any(Number));

    el.disparar('pointerup', pointerEv({ pointerId: 7, clientX: 102, clientY: 280, buttons: 0 }));
    expect(el.releasePointerCapture).toHaveBeenCalledTimes(1);
    expect(el.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(onAtualizar).toHaveBeenCalledTimes(1);

    limpar();
  });

  it('mantém o tratamento de touch intacto sem usar setPointerCapture', () => {
    const el = criarElementoFake();
    const onAtualizar = vi.fn().mockResolvedValue(undefined);
    const onOffset = vi.fn();
    const limpar = vincularPullToRefresh(el as unknown as HTMLElement, {
      isAtualizando: () => false,
      onAtualizar,
      onOffset,
    });

    const preventDefault = vi.fn();
    el.disparar('touchstart', { touches: [{ clientX: 100, clientY: 100 }], target: null });
    el.disparar('touchmove', { touches: [{ clientX: 100, clientY: 102 }], cancelable: true, preventDefault });
    expect(preventDefault).toHaveBeenCalled();
    expect(onOffset).toHaveBeenLastCalledWith(expect.any(Number));

    el.disparar('touchmove', { touches: [{ clientX: 100, clientY: 280 }], cancelable: true, preventDefault });
    el.disparar('touchend', {});

    expect(el.setPointerCapture).not.toHaveBeenCalled();
    expect(onAtualizar).toHaveBeenCalledTimes(1);

    limpar();
  });
});
