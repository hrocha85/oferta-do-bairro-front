import { describe, expect, it } from 'vitest';
import {
  adicionarOfertaNaLista,
  alterarQuantidadeNaLista,
  ofertaNaLista,
  quantidadeItem,
} from './listaOferta';

const o = { nome: 'Café 500 g' };

describe('lista de ofertas', () => {
  it('adiciona com quantidade 1 e reconhece item na lista', () => {
    const lista = adicionarOfertaNaLista([], o);
    expect(ofertaNaLista(lista, o)).toBe(true);
    expect(quantidadeItem(lista[0])).toBe(1);
  });

  it('aumenta e diminui quantidade; em 0 remove o item', () => {
    let lista = adicionarOfertaNaLista([], o);
    lista = alterarQuantidadeNaLista(lista, o, 1);
    expect(quantidadeItem(lista[0])).toBe(2);
    lista = alterarQuantidadeNaLista(lista, o, -1);
    expect(quantidadeItem(lista[0])).toBe(1);
    lista = alterarQuantidadeNaLista(lista, o, -1);
    expect(lista).toEqual([]);
    expect(ofertaNaLista(lista, o)).toBe(false);
  });

  it('não duplica ao adicionar de novo', () => {
    const lista = adicionarOfertaNaLista(adicionarOfertaNaLista([], o), o);
    expect(lista).toHaveLength(1);
  });
});
