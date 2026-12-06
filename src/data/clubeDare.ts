/** Clube Varandas DARE (Henrique chama de "Clube Daré"). */
export const NOME_CLUBE_DARE = 'Clube Daré';
export const NOME_CLUBE_DARE_OFICIAL = 'Clube Varandas DARE';
export const URL_APP_CLUBE_DARE = 'https://supermercadovarandas.com.br/appvarandas/';

export const TEXTO_ATIVACAO_CLUBE_DARE =
  'Para pagar esse preço, baixe o app Clube Varandas DARE, cadastre-se e identifique-se com o CPF no caixa. Ative os descontos em Meus Descontos no app.';

export const ROTULO_PRECO_CLUBE_DARE = 'Preço Clube Daré';
export const ROTULO_CASHBACK_CLUBE_DARE = 'Cashback Clube Daré';

export function ofertaDeClube(o: { exigeClube?: string; precoClube?: number; cashbackClube?: number }): boolean {
  return !!o.exigeClube || o.precoClube != null || o.cashbackClube != null;
}

export function rotuloSeloClube(o: { precoClube?: number; cashbackClube?: number; exigeClube?: string }): string {
  if (o.precoClube == null && o.cashbackClube != null) return ROTULO_CASHBACK_CLUBE_DARE;
  return ROTULO_PRECO_CLUBE_DARE;
}
