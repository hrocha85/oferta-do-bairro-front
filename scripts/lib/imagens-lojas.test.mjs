import { describe, expect, it } from 'vitest';
import { avaliarCandidatoLoja } from './imagens-lojas.mjs';

describe('avaliarCandidatoLoja (foto do catálogo da loja só com marca, nome e tamanho iguais)', () => {
  const oferta = { nome: 'Leite de Coco Bom Coco', marca: 'Bom Coco', unidade: 'pet 200 ml' };

  it('aceita o mesmo produto e tamanho', () => {
    expect(avaliarCandidatoLoja(oferta, { nome: 'Leite de Coco Bom Coco 200ml', marca: 'Bom Coco' })).toBe(0);
  });

  it('recusa tamanho diferente', () => {
    expect(avaliarCandidatoLoja(oferta, { nome: 'Leite de Coco Bom Coco 500ml', marca: 'Bom Coco' })).toBeNull();
  });

  it('recusa outra marca e outro produto da mesma família', () => {
    expect(avaliarCandidatoLoja(oferta, { nome: 'Leite de Coco Mais Coco 200ml', marca: 'Mais Coco' })).toBeNull();
    expect(avaliarCandidatoLoja(oferta, { nome: 'Coco Ralado Bom Coco 200g', marca: 'Bom Coco' })).toBeNull();
  });

  it('recusa oferta genérica (vários sabores) e item sem tamanho', () => {
    expect(avaliarCandidatoLoja({ nome: 'Biscoito Bauducco vários sabores', marca: 'Bauducco', unidade: '80 g' }, { nome: 'Biscoito Bauducco Chocolate 80g', marca: 'Bauducco' })).toBeNull();
    expect(avaliarCandidatoLoja({ nome: 'Rodo Alklin', unidade: 'unidade' }, { nome: 'Rodo Alklin', marca: 'Alklin' })).toBeNull();
  });

  it('aceita no máximo uma palavra a mais no catálogo', () => {
    const o = { nome: 'Leite Condensado Italac Semidesnatado', marca: 'Italac', unidade: 'TP 395 g' };
    expect(avaliarCandidatoLoja(o, { nome: 'Leite Condensado Italac Semidesnatado Light 395g', marca: 'Italac' })).toBe(1);
    expect(avaliarCandidatoLoja(o, { nome: 'Leite Condensado Italac Semidesnatado Zero Lactose Caixa 395g', marca: 'Italac' })).toBeNull();
  });
});
