import { describe, expect, it } from 'vitest';
import { extrairTamanhoProduto, mesmoTamanho, tamanhoDaOferta } from './tamanhoProduto';
import { identidadeProduto, mesmoProduto } from './mesmoProduto';

const t = (nome: string, unidade?: string | null) => extrairTamanhoProduto(nome, unidade)?.texto ?? null;

describe('extrairTamanhoProduto', () => {
  it('lê volume e peso da embalagem ou do nome', () => {
    expect(t('Leite de Coco Bom Coco', 'pet 200 ml')).toBe('200 ml');
    expect(t('RACAO WHISKAS PEIXE 500G', 'unidade')).toBe('500 g');
    expect(t('Gelatina Bretzke UVA 30 Gramas')).toBe('30 g');
    expect(t('Iogurte Grego 1.5 L')).toBe('1,5 L');
    expect(t('Arroz Tio João 5kg')).toBe('5 kg');
  });

  it('o nome vence a unidade "200g" que a coleta do Varandas usava como padrão', () => {
    expect(t('Cerveja Corona Long Neck 330ml', '200g')).toBe('330 ml');
    expect(t('Leite Condensado Piracanjuba 0% Lactose 395g', '200g')).toBe('395 g');
  });

  it('usa a embalagem quando o nome só cita porção ou promoção leve/pague', () => {
    expect(t('Bebida Láctea Whey Piracanjuba 23 g proteína (vários sabores)', 'TP 250 ml')).toBe('250 ml');
    expect(t('Cereal Matinal Nescau LV 770 g PG 620 g', '620 g')).toBe('620 g');
  });

  it('entende pacotes, rolos e unidades', () => {
    expect(t('Leite Fermentado Yakult', 'pack 6x80 g')).toBe('6 x 80 g');
    expect(t('Papel Higiênico Neve Folha Dupla 30 m', 'pacote 12 rolos')).toBe('12 rolos');
    expect(t('Fraldas Jumbinho Tamanho M COM 20 Unidades')).toBe('20 un');
    expect(t('Toalha Umedecida Piquitucho unidades', 'Pacote com 60')).toBe('60 un');
  });

  it('mostra faixa quando a loja traz dois tamanhos', () => {
    expect(t('Shampoo Dove 350 ml/370 ml', '350–370 ml')).toBe('350–370 ml');
  });

  it('item vendido por quilo ou sem medida', () => {
    expect(t('Melao Pele De Sapo Kg (kg)', 'kg')).toBe('por kg');
    expect(t('Biscoito Recheado Visconti Chocolate/Morango', 'unidade')).toBeNull();
    expect(t('Rodo Alklin 40 cm sem cabo', 'unidade')).toBeNull();
    expect(t('Item qualquer', 'N/A')).toBeNull();
  });

  it('compara pela chave canônica (1 L = 1000 ml)', () => {
    expect(mesmoTamanho(extrairTamanhoProduto('Suco 1 L'), extrairTamanhoProduto('Suco 1000 ml'))).toBe(true);
    expect(mesmoTamanho(extrairTamanhoProduto('Suco 1 L'), extrairTamanhoProduto('Suco 500 ml'))).toBe(false);
    expect(mesmoTamanho(null, extrairTamanhoProduto('Suco 500 ml'))).toBe(false);
  });

  it('tamanhoDaOferta prefere o campo já calculado', () => {
    expect(tamanhoDaOferta({ nome: 'Suco', tamanho: '2 L' })).toBe('2 L');
    expect(tamanhoDaOferta({ nome: 'Suco 1 L' })).toBe('1 L');
  });
});

describe('mesmoProduto ("Também tem aqui")', () => {
  const id = (nome: string, marca?: string, unidade?: string) => identidadeProduto({ nome, marca, unidade });

  it('não junta leites diferentes só porque começam com "Leite"', () => {
    const coco = id('Leite de Coco Bom Coco', 'Bom Coco', 'pet 200 ml');
    expect(mesmoProduto(coco, id('Leite Condensado Italac Semidesnatado', 'Italac', 'TP 395 g'))).toBe(false);
    expect(mesmoProduto(coco, id('Leite Piracanjuba Zero Lact 395G (unidade)'))).toBe(false);
  });

  it('não junta tamanhos diferentes do mesmo produto', () => {
    const a = id('Leite de Coco Bom Coco', 'Bom Coco', 'pet 200 ml');
    expect(mesmoProduto(a, id('Leite de Coco Bom Coco 500 ml', 'Bom Coco'))).toBe(false);
    expect(mesmoProduto(a, id('Leite de Coco Bom Coco', 'Bom Coco'))).toBe(false);
  });

  it('junta o mesmo produto e tamanho escritos de formas diferentes', () => {
    const a = id('Leite Condensado Italac Semidesnatado', 'Italac', 'TP 395 g');
    expect(mesmoProduto(a, id('Leite Condensado Italac Semidesnatado 395 Gramas'))).toBe(true);
    expect(mesmoProduto(a, id('LEITE CONDENSADO ITALAC SEMIDESNATADO 395G', 'Italac'))).toBe(true);
  });

  it('marcas diferentes não se juntam', () => {
    expect(mesmoProduto(id('Leite Condensado 395 g', 'Italac'), id('Leite Condensado 395 g', 'Piracanjuba'))).toBe(false);
  });
});
