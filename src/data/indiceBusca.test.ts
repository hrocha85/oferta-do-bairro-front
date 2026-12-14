import { describe, expect, it } from 'vitest';
import {
  buscaTolerante,
  construirIndiceBusca,
  contarOfertas,
  corrigirConsulta,
  distanciaEdicao,
  notaParecenca,
  palavrasPopulares,
  sugerirBusca,
  tokensBusca,
} from './indiceBusca';
import type { Mercado, Oferta } from './types';
import { buscaOfertas } from './util';

const mercados = [
  { id: 'extra', nome: 'Extra Santos', nomeCurto: 'Extra' },
  { id: 'colosso', nome: 'Colosso Pompeia', nomeCurto: 'Colosso' },
] as Mercado[];

let n = 0;
const of = (nome: string, mercadoId = 'extra'): Oferta => ({ id: 'o' + n++, nome, mercadoId, categoria: 'mercearia', preco: 5 }) as unknown as Oferta;

const ofertas: Oferta[] = [
  of('Leite Integral Piracanjuba 1L'),
  of('Leite Integral Piracanjuba 1L', 'colosso'),
  of('Leite Desnatado Parmalat 1L'),
  of('Café Pilão Tradicional 500g'),
  of('Café Melitta Extraforte 250g', 'colosso'),
  of('Maçã Fuji kg'),
  of('Maca Gala kg', 'colosso'),
  of('Arroz Tio João Tipo 1 5kg'),
  of('Uva Thompson sem semente kg'),
  of('Refrigerante Coca-Cola 2L'),
];
const indice = construirIndiceBusca(ofertas, mercados);

describe('distanciaEdicao', () => {
  it('conta troca, falta e sobra de letra', () => {
    expect(distanciaEdicao('leide', 'leite', 2)).toBe(1);
    expect(distanciaEdicao('lieet', 'leite', 2)).toBeLessThanOrEqual(2);
    expect(distanciaEdicao('leiet', 'leite', 2)).toBe(1); // troca de vizinhas
    expect(distanciaEdicao('abc', 'xyzxyz', 1)).toBe(2);
  });
});

describe('tolerância', () => {
  it('não tolera erro em palavras de até 3 letras', () => {
    expect(notaParecenca('uvo', 'uva')).toBeNull();
    expect(notaParecenca('uva', 'uvas')).toBe(0);
  });
  it('1 erro em palavras de 4 a 7 letras; 2 em palavras longas', () => {
    expect(notaParecenca('leide', 'leite')).toBe(1);
    expect(notaParecenca('leidd', 'leite')).toBeNull();
    expect(notaParecenca('refrigerente', 'refrigerante')).toBe(1);
    expect(notaParecenca('refrijerente', 'refrigerante')).toBe(2);
  });
  it('aceita erro no começo da palavra ainda sendo digitada', () => {
    expect(notaParecenca('leid', 'leite')).toBe(1.5);
  });
});

describe('busca tolerante', () => {
  it('"Leide" acha as ofertas de leite', () => {
    expect(buscaOfertas(ofertas, mercados, 'Leide')).toHaveLength(0);
    const r = buscaTolerante(indice, ofertas, 'Leide');
    expect(r?.ofertas).toHaveLength(3);
    expect(r?.corrigida).toBe('Leite');
  });
  it('devolve null quando nada se parece', () => {
    expect(buscaTolerante(indice, ofertas, 'zzzzz')).toBeNull();
  });
  it('só considera as ofertas visíveis', () => {
    const r = buscaTolerante(indice, ofertas.slice(0, 1), 'Leide');
    expect(r?.ofertas).toHaveLength(1);
  });
});

describe('sugestões', () => {
  it('"Leide" sugere Leite com a quantidade de ofertas', () => {
    const s = sugerirBusca(indice, 'Leide');
    expect(s[0]).toMatchObject({ tipo: 'palavra', texto: 'Leite', ofertas: 3 });
  });
  it('"cafe" sugere Café com acento', () => {
    const s = sugerirBusca(indice, 'cafe');
    expect(s[0]).toMatchObject({ texto: 'Café', ofertas: 2 });
  });
  it('"maca" sugere Maçã (grafia com acento) contando as duas ofertas', () => {
    expect(sugerirBusca(indice, 'maca')[0]).toMatchObject({ texto: 'Maçã', ofertas: 2 });
  });
  it('completa o que está sendo digitado e lista produtos do catálogo', () => {
    const s = sugerirBusca(indice, 'leit');
    expect(s.map((x) => x.texto)).toEqual(expect.arrayContaining(['Leite', 'Leite Integral Piracanjuba 1L']));
    expect(s.find((x) => x.texto === 'Leite Integral Piracanjuba 1L')?.ofertas).toBe(2);
  });
  it('respeita o máximo e não repete', () => {
    const muitas = Array.from({ length: 30 }, (_, i) => of('Leite Marca' + String.fromCharCode(65 + i) + ' 1L'));
    const s = sugerirBusca(construirIndiceBusca(muitas, mercados), 'lei', 8);
    expect(s.length).toBeLessThanOrEqual(8);
    expect(new Set(s.map((x) => x.texto)).size).toBe(s.length);
  });
  it('mantém o que veio antes da última palavra', () => {
    const s = sugerirBusca(indice, 'leite desn');
    expect(s[0].texto.startsWith('leite ')).toBe(true);
  });
  it('sem texto, sem sugestões; filtro altera a contagem', () => {
    expect(sugerirBusca(indice, '  ')).toEqual([]);
    const s = sugerirBusca(indice, 'cafe', 8, (o) => o.mercadoId === 'colosso');
    expect(s[0]).toMatchObject({ texto: 'Café', ofertas: 1 });
  });
  it('a contagem bate com a busca normal da lista', () => {
    for (const t of ['leite', 'cafe', 'maca', 'extra']) {
      expect(contarOfertas(indice, tokensBusca(t))).toBe(buscaOfertas(ofertas, mercados, t).length);
    }
  });
});

describe('Você quis dizer', () => {
  it('corrige a palavra', () => {
    expect(corrigirConsulta(indice, 'Leide')).toBe('Leite');
    expect(corrigirConsulta(indice, 'arroz')).toBe('Arroz'); // grafia exibida
    expect(corrigirConsulta(indice, 'arro')).toBeNull(); // ainda digitando, começa certo
    expect(corrigirConsulta(indice, 'arroz tio joao')).toBe('Arroz Tio João');
  });
  it('devolve a grafia com acento quando só faltou o acento', () => {
    expect(corrigirConsulta(indice, 'cafe')).toBe('Café');
  });
  it('null quando não há nada parecido', () => {
    expect(corrigirConsulta(indice, 'xkcdw')).toBeNull();
  });
  it('lista palavras populares', () => {
    expect(palavrasPopulares(indice, 3)[0]).toBe('Leite');
  });
});
