import { describe, expect, it } from 'vitest';
import { resolverImagemGerada } from './imagemGerada';

describe('imagemGerada', () => {
  it('mapeia tomate-salada kg', () => {
    const r = resolverImagemGerada('Tomate-salada (kg)', '');
    expect(r?.src).toBe('/img/tomate-kg.webp');
  });

  it('mapeia alface crespa', () => {
    const r = resolverImagemGerada('Alface Crespa UN (unidade)', '');
    expect(r?.src).toBe('/img/alface-crespa.webp');
  });
});