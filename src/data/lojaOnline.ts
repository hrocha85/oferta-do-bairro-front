/** Preço da loja virtual (Sicompra etc.), distinto do preço de clube. */
export const ROTULO_PRECO_LOJA_ONLINE = 'Preço da loja online';
export const TEXTO_PRECO_LOJA_ONLINE = 'Válido só para compras no site da loja.';

export function ofertaLojaOnline(o: { lojaOnline?: boolean; exigeClube?: string; precoClube?: number; cashbackClube?: number }): boolean {
  if (o.exigeClube || o.precoClube != null || o.cashbackClube != null) return false;
  return !!o.lojaOnline;
}
