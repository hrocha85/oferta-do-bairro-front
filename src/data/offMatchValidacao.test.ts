import { describe, expect, it } from 'vitest';
import {
  cortesKgCompativel,
  embalagemCompativel,
  extrairQuantidade,
  extrairTipoEmbalagem,
  validarMatchOff,
  vendidoPorKg,
} from './offMatchValidacao';

describe('embalagem e quantidade', () => {
  it('rejeita lata 473 ml vs 350 ml', () => {
    const ok = embalagemCompativel(
      'Cerveja Heineken (lata 473 ml)',
      'CERVEJA HEINEKEN LATA 350 ML',
    );
    expect(ok).toBe(false);
  });

  it('rejeita keg vs lata', () => {
    expect(extrairTipoEmbalagem('Cerveja Heineken (keg 5L)')).toBe('keg');
    expect(extrairTipoEmbalagem('CERVEJA HEINEKEN LATA 350 ML')).toBe('lata');
    expect(embalagemCompativel('Cerveja Heineken (keg 5L)', 'CERVEJA HEINEKEN LATA 350 ML')).toBe(false);
  });

  it('aceita mesma embalagem e volume próximo', () => {
    expect(extrairQuantidade('Leite condensado TP 395 g')?.unidade).toBe('g');
    expect(
      embalagemCompativel(
        'Leite condensado Piracanjuba (TP 395 g)',
        'leite condensado Piracanjuba 395 g',
      ),
    ).toBe(true);
  });
});

describe('produtos por kg', () => {
  it('detecta venda por kg', () => {
    expect(vendidoPorKg('Picanha bovina (kg)', '')).toBe(true);
    expect(vendidoPorKg('Presunto cozido (peça) Seara (kg)', '')).toBe(true);
  });

  it('rejeita ave supreme vs coxa de frango', () => {
    expect(
      cortesKgCompativel(
        'Ave temperada congelada Sadia Supreme (kg)',
        'Sadia',
        'Coxa De Frango Congelada Temperada Sadia Frango Fácil 800g',
      ),
    ).toBe(false);
    expect(
      validarMatchOff(
        { nome: 'Ave temperada congelada Sadia Supreme (kg)', marca: 'Sadia' },
        { product_name: 'Coxa De Frango Congelada Temperada Sadia Frango Fácil 800g' },
      ),
    ).toBe(false);
  });

  it('aceita presunto cozido com mesmo corte', () => {
    expect(
      validarMatchOff(
        { nome: 'Presunto cozido (peça) Seara (kg)', marca: 'Seara' },
        { product_name: 'Presunto Cozido - Seara' },
      ),
    ).toBe(true);
  });
});