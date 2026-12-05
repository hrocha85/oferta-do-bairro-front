import { describe, expect, it } from 'vitest';
import { resolverImagemOferta } from './imagemOferta';
import { tierDeImagemResolvida, tierImagemOferta } from './tierImagemOferta';

describe('tierImagemOferta', () => {
  it('prioriza foto real sobre ilustração', () => {
    expect(tierDeImagemResolvida({ modo: 'openfoodfacts', src: 'x', mostrarSeloIlustrativo: false })).toBe(0);
    expect(tierDeImagemResolvida({ modo: 'ilustracao', src: '/img/x.webp', mostrarSeloIlustrativo: true })).toBe(1);
    expect(tierDeImagemResolvida({ modo: 'generico', arte: 'produto', mostrarSeloIlustrativo: true })).toBe(2);
  });

  it('IA manifest conta como tier 1', () => {
    const o = { nome: 'Tomate-salada (kg)', marca: undefined, foto: 'ia' as const };
    const t = tierImagemOferta(o, {}, {
      tiposIlustracao: { porChave: { 'tomate-salada-kg': 'tomate' }, tipos: {} },
      manifestIa: { version: 1, slugs: ['tomate'], paths: { tomate: '/img/tomate-kg.webp' } },
    });
    expect(t).toBe(1);
    const img = resolverImagemOferta(o, {}, {
      tiposIlustracao: { porChave: { 'tomate-salada-kg': 'tomate' }, tipos: {} },
      manifestIa: { version: 1, slugs: ['tomate'], paths: { tomate: '/img/tomate-kg.webp' } },
    });
    expect(img.src).toBe('/img/tomate-kg.webp');
  });
});