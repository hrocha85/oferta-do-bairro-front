import type { ItemLista, Oferta } from './types';

export function ofertaNaLista(lista: ItemLista[], o: Pick<Oferta, 'nome'>): boolean {
  return lista.some((i) => i.texto === o.nome);
}

export function toggleOfertaNaLista(
  lista: ItemLista[],
  o: Pick<Oferta, 'nome'>,
): { lista: ItemLista[]; adicionou: boolean } {
  if (ofertaNaLista(lista, o)) {
    return { lista: lista.filter((i) => i.texto !== o.nome), adicionou: false };
  }
  return {
    lista: [...lista, { id: Date.now().toString(36), texto: o.nome, feito: false }],
    adicionou: true,
  };
}

export function adicionarOfertaNaLista(lista: ItemLista[], o: Pick<Oferta, 'nome'>): ItemLista[] {
  return [...lista, { id: Date.now().toString(36), texto: o.nome, feito: false }];
}