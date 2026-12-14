import { describe, expect, it } from 'vitest';
import { entradaCatalogoImagem, resolverImagemOferta, type ImagemProdutoExterna } from './imagemOferta';
import { expandirOfertas } from './ofertasCatalogo';

const foto = (imageUrl: string, extra: Partial<ImagemProdutoExterna> = {}): ImagemProdutoExterna => ({
  imageUrl,
  produtoUrl: 'https://exemplo/p',
  license: 'loja',
  ...extra,
});

describe('foto do catálogo por tamanho', () => {
  const coco = { nome: 'Leite de Coco Bom Coco', marca: 'Bom Coco', unidade: 'pet 200 ml', foto: 'ia' as const };

  it('usa a foto da loja gravada com o tamanho da oferta e não mostra selo ilustrativo', () => {
    const imagens = { 'bom-coco::leite-de-coco-bom-coco@200ml': foto('https://loja/200.png') };
    const r = resolverImagemOferta(coco, imagens);
    expect(r).toMatchObject({ modo: 'loja', src: 'https://loja/200.png', mostrarSeloIlustrativo: false });
  });

  it('não usa a foto de outro tamanho', () => {
    const imagens = { 'bom-coco::leite-de-coco-bom-coco@500ml': foto('https://loja/500.png') };
    expect(entradaCatalogoImagem(coco, imagens)).toBeUndefined();
    expect(resolverImagemOferta(coco, imagens).modo).not.toBe('loja');
  });

  it('descarta foto do Open Food Facts quando a embalagem da foto é de outro tamanho', () => {
    const off = foto('https://off/x.jpg', { license: 'CC BY-SA', offQuantity: '500 ml' });
    expect(entradaCatalogoImagem(coco, { 'bom-coco::leite-de-coco-bom-coco': off })).toBeUndefined();
    const igual = foto('https://off/y.jpg', { license: 'CC BY-SA', offQuantity: '200ml' });
    expect(entradaCatalogoImagem(coco, { 'bom-coco::leite-de-coco-bom-coco': igual })).toBe(igual);
  });

  it('mantém a foto do OFF quando a embalagem do OFF não informa tamanho (match já validado na coleta)', () => {
    const off = foto('https://off/z.jpg', { license: 'CC BY-SA', offQuantity: '' });
    const r = resolverImagemOferta(coco, { 'bom-coco::leite-de-coco-bom-coco': off });
    expect(r.modo).toBe('openfoodfacts');
  });
});

describe('expandirOfertas: tamanho', () => {
  it('preenche o campo tamanho a partir do nome ou da embalagem', () => {
    const [o] = expandirOfertas([
      { id: 'a', mercadoIds: ['m1'], nome: 'Leite de Coco Bom Coco', unidade: 'pet 200 ml', preco: 1.89, mediaBairro: 1.89, categoria: 'mercearia', fonte: 'Site' },
    ]);
    expect(o?.tamanho).toBe('200 ml');
  });

  it('respeita o tamanho já calculado pela coleta', () => {
    const [o] = expandirOfertas([
      { id: 'a', mercadoIds: ['m1'], nome: 'Suco', tamanho: '2 L', preco: 1, mediaBairro: 1, categoria: 'mercearia', fonte: 'Site' },
    ]);
    expect(o?.tamanho).toBe('2 L');
  });
});
