import type { ItemLista, Oferta } from './types';

export function ofertaNaLista(lista: ItemLista[], o: Pick<Oferta, 'nome'>): boolean {
  return lista.some((i) => i.texto === o.nome);
}

export function itemDaOferta(lista: ItemLista[], o: Pick<Oferta, 'nome'>): ItemLista | undefined {
  return lista.find((i) => i.texto === o.nome);
}

export function quantidadeItem(item: ItemLista): number {
  const q = item.quantidade;
  if (typeof q !== 'number' || !Number.isFinite(q) || q < 1) return 1;
  return Math.floor(q);
}

export function toggleOfertaNaLista(
  lista: ItemLista[],
  o: Pick<Oferta, 'nome'>,
): { lista: ItemLista[]; adicionou: boolean } {
  if (ofertaNaLista(lista, o)) {
    return { lista: lista.filter((i) => i.texto !== o.nome), adicionou: false };
  }
  return {
    lista: [...lista, { id: Date.now().toString(36), texto: o.nome, feito: false, quantidade: 1 }],
    adicionou: true,
  };
}

export function adicionarOfertaNaLista(lista: ItemLista[], o: Pick<Oferta, 'nome'>): ItemLista[] {
  if (ofertaNaLista(lista, o)) return lista;
  return [...lista, { id: Date.now().toString(36), texto: o.nome, feito: false, quantidade: 1 }];
}

/** Soma `delta` à quantidade; em 0 ou menos, remove o item da lista. */
export function alterarQuantidadeNaLista(
  lista: ItemLista[],
  o: Pick<Oferta, 'nome'>,
  delta: number,
): ItemLista[] {
  const item = itemDaOferta(lista, o);
  if (!item) {
    if (delta <= 0) return lista;
    return adicionarOfertaNaLista(lista, o);
  }
  const nova = quantidadeItem(item) + delta;
  if (nova <= 0) return lista.filter((i) => i.texto !== o.nome);
  return lista.map((i) => (i.id === item.id ? { ...i, quantidade: nova } : i));
}
