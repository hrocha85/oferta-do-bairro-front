/**
 * Nome da campanha: só o que a loja publicou (título de encarte, reel, banner).
 * Não inventa nome. Preço de clube (ex.: Clube Daré) é campo separado.
 */

export type FonteCampanha = {
  campanha?: string | null;
  fonteUrl?: string | null;
  observacao?: string | null;
};

/** Remove espaços e trata vazio como ausente. */
export function normalizarCampanha(valor?: string | null): string | undefined {
  const t = valor?.trim();
  return t ? t : undefined;
}

/**
 * Extrai o nome publicado na fonte, sem inventar.
 * Aceita `encarte "Título"`, `encarte <id> "Título"`, `encarte Boa do Dia …`,
 * `Reel "Título"` e `Jornal "Título"` na observação.
 * Ignora identificador de encarte, slug de URL e chamadas de produto.
 */
export function campanhaDaFonte(fonte: FonteCampanha): string | undefined {
  const direta = normalizarCampanha(fonte.campanha);
  if (direta) return direta;

  const url = fonte.fonteUrl ?? '';
  const encarteCitado = url.match(/encarte\s+(?:[^"\s]+\s+)?"([^"]+)"/i);
  if (encarteCitado?.[1]) return normalizarCampanha(encarteCitado[1]);

  const boaDoDia = url.match(/encarte\s+(Boa do Dia)\b/i);
  if (boaDoDia?.[1]) return 'Boa do Dia';

  const obs = fonte.observacao ?? '';
  const reel = obs.match(/\bReel\s+"([^"]+)"/i);
  if (reel?.[1]) return normalizarCampanha(reel[1]);
  const jornal = obs.match(/\bJornal\s+"([^"]+)"/i);
  if (jornal?.[1]) return normalizarCampanha(jornal[1]);

  return undefined;
}

/** Campanhas distintas, as mais frequentes primeiro (para os chips da Home). */
export function listarCampanhas(ofertas: readonly { campanha?: string | null }[]): string[] {
  const n = new Map<string, number>();
  for (const o of ofertas) {
    const nome = normalizarCampanha(o.campanha);
    if (!nome) continue;
    n.set(nome, (n.get(nome) ?? 0) + 1);
  }
  return [...n.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
    .map(([nome]) => nome);
}
