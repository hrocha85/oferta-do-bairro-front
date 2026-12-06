import { describe, expect, it } from 'vitest';
import {
  resolverImagemOferta,
  urlImagemUtilizavel,
  type ContextoImagemOferta,
  type ImagemProdutoExterna,
} from './imagemOferta';

const ctxTomate: ContextoImagemOferta = {
  tiposIlustracao: { porChave: { 'tomate-salada-kg': 'tomate' }, tipos: {} },
  manifestIa: { version: 1, slugs: ['tomate'], paths: { tomate: '/img/tomate-kg.webp' } },
};

const ctxCoco: ContextoImagemOferta = {
  tiposIlustracao: { porChave: { 'ducoco::coco-ralado-ducoco-pacote-100g': 'coco-ralado' }, tipos: {} },
  manifestIa: { version: 1, slugs: ['coco-ralado'], paths: { 'coco-ralado': '/img/ia/coco-ralado.webp' } },
};

describe('urlImagemUtilizavel', () => {
  it('rejeita vazio, nulo e só espaços', () => {
    expect(urlImagemUtilizavel(undefined)).toBe(false);
    expect(urlImagemUtilizavel(null)).toBe(false);
    expect(urlImagemUtilizavel('')).toBe(false);
    expect(urlImagemUtilizavel('   ')).toBe(false);
  });

  it('rejeita URLs já marcadas como inválidas', () => {
    const bad = new Set(['https://ex/x.jpg']);
    expect(urlImagemUtilizavel('https://ex/x.jpg', bad)).toBe(false);
    expect(urlImagemUtilizavel('https://ex/ok.jpg', bad)).toBe(true);
  });
});

describe('resolverImagemOferta', () => {
  it('cai na ilustração de IA quando não há foto da API nem no catálogo', () => {
    const o = { nome: 'Tomate-salada (kg)', marca: undefined, foto: 'ia' as const };
    const img = resolverImagemOferta(o, {}, ctxTomate);
    expect(img).toMatchObject({
      modo: 'ilustracao',
      src: '/img/tomate-kg.webp',
      mostrarSeloIlustrativo: true,
    });
    expect(img.creditoOff).toBeUndefined();
  });

  it('ignora imageUrl vazio da API/catálogo e usa a IA', () => {
    const o = { nome: 'Tomate-salada (kg)', marca: undefined, foto: 'ia' as const, imagemLojaUrl: '  ' };
    const imagens: Record<string, ImagemProdutoExterna> = {
      'tomate-salada-kg': {
        imageUrl: '',
        produtoUrl: 'https://br.openfoodfacts.org/produto/x',
        license: 'CC BY-SA',
      },
    };
    const img = resolverImagemOferta(o, imagens, ctxTomate);
    expect(img.modo).toBe('ilustracao');
    expect(img.src).toBe('/img/tomate-kg.webp');
    expect(img.mostrarSeloIlustrativo).toBe(true);
    expect(img.creditoOff).toBeUndefined();
  });

  it('quando a foto da loja ou OFF falha, esconde o crédito e mostra a IA', () => {
    const o = {
      nome: 'Coco Ralado Ducoco (pacote 100g)',
      marca: 'Ducoco',
      foto: 'ia' as const,
      imagemLojaUrl: 'https://cdn.loja/foto-morta.jpg',
    };
    const imagens: Record<string, ImagemProdutoExterna> = {
      'ducoco::coco-ralado-ducoco-pacote-100g': {
        imageUrl: 'https://images.openfoodfacts.org/images/products/789/601/660/3709/front_pt.400.jpg',
        produtoUrl: 'https://br.openfoodfacts.org/produto/7896016603709',
        license: 'CC BY-SA',
      },
    };
    const first = resolverImagemOferta(o, imagens, ctxCoco);
    expect(first.modo).toBe('loja');
    expect(first.mostrarSeloIlustrativo).toBe(false);

    const aposLoja = resolverImagemOferta(o, imagens, ctxCoco, {
      srcsInvalidos: new Set([first.src!]),
    });
    expect(aposLoja.modo).toBe('openfoodfacts');
    expect(aposLoja.creditoOff?.label).toBe('Foto: Open Food Facts');

    const aposOff = resolverImagemOferta(o, imagens, ctxCoco, {
      srcsInvalidos: new Set([first.src!, aposLoja.src!]),
    });
    expect(aposOff).toMatchObject({
      modo: 'ilustracao',
      src: '/img/ia/coco-ralado.webp',
      mostrarSeloIlustrativo: true,
    });
    expect(aposOff.creditoOff).toBeUndefined();
  });

  it('quando a IA também falha, usa o ícone da categoria com selo ilustrativo', () => {
    const o = { nome: 'Detergente Ypê 500 ml', marca: 'Ypê', foto: 'ia' as const };
    const chave = 'ype::detergente-ype-500-ml';
    const ctx: ContextoImagemOferta = {
      tiposIlustracao: { porChave: { [chave]: 'detergente' }, tipos: {} },
      manifestIa: { version: 1, slugs: ['detergente'], paths: { detergente: '/img/ia/detergente.webp' } },
    };
    const ia = resolverImagemOferta(o, {}, ctx);
    expect(ia.src).toBe('/img/ia/detergente.webp');
    expect(ia.mostrarSeloIlustrativo).toBe(true);

    const fallback = resolverImagemOferta(o, {}, ctx, { srcsInvalidos: new Set(['/img/ia/detergente.webp']) });
    expect(fallback.src).toBeUndefined();
    expect(fallback.arte).toBeTruthy();
    expect(fallback.mostrarSeloIlustrativo).toBe(true);
    expect(fallback.creditoOff).toBeUndefined();
  });

  it('produto sem IA no manifesto cai no ícone da categoria, nunca numa foto de outro item', () => {
    const o = { nome: 'Item genérico XYZQ-9000', marca: 'MarcaInventada', foto: 'ia' as const };
    const img = resolverImagemOferta(o, {}, ctxTomate);
    expect(img.src).toBeUndefined();
    expect(img.arte).toBe('produto');
    expect(img.modo).toBe('generico');
    expect(img.mostrarSeloIlustrativo).toBe(true);
    expect(img.creditoOff).toBeUndefined();
  });
});
