/** Redes de hortifruti: promoções do dia / enquanto durarem os estoques. */
const REDES = [/colosso/i, /viva\s*la\s*fruta/i, /vivalafruta/i];

export function isLojaHortifruti(
  loja?: { id?: string; rede?: string; nome?: string; nomeCurto?: string } | null,
): boolean {
  if (!loja) return false;
  const texto = [loja.rede, loja.id, loja.nome, loja.nomeCurto].filter(Boolean).join(' ');
  return REDES.some((re) => re.test(texto));
}
