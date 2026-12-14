import { describe, expect, it } from 'vitest';
import { decidirAberto, ehArrasteVertical, limitar } from './painelArrastar';

describe('painel arrastável do mapa', () => {
  it('puxão rápido para baixo recolhe e para cima abre', () => {
    expect(decidirAberto({ deslocamento: 20, maximo: 200, velocidade: 0.8 })).toBe(false);
    expect(decidirAberto({ deslocamento: 180, maximo: 200, velocidade: -0.8 })).toBe(true);
  });

  it('sem velocidade, vale a metade do caminho', () => {
    expect(decidirAberto({ deslocamento: 60, maximo: 200, velocidade: 0 })).toBe(true);
    expect(decidirAberto({ deslocamento: 140, maximo: 200, velocidade: 0.1 })).toBe(false);
  });

  it('sem conteúdo para recolher, fica aberto', () => {
    expect(decidirAberto({ deslocamento: 0, maximo: 0, velocidade: 1 })).toBe(true);
  });

  it('só considera arraste vertical depois do limiar', () => {
    expect(ehArrasteVertical(0, 4)).toBe(false);
    expect(ehArrasteVertical(2, 30)).toBe(true);
    expect(ehArrasteVertical(40, 12)).toBe(false);
  });

  it('limita o deslocamento', () => {
    expect(limitar(-5, 0, 100)).toBe(0);
    expect(limitar(250, 0, 100)).toBe(100);
    expect(limitar(40, 0, 100)).toBe(40);
  });
});
