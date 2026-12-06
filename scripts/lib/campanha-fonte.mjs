/**
 * Nome da campanha: só o que a loja publicou (título de encarte, reel, banner).
 * Não inventa nome. Preço de clube (ex.: Clube Daré) é campo separado.
 * Espelha src/data/campanhaOferta.ts — mantenha as duas iguais.
 */

export function normalizarCampanha(valor) {
  const t = typeof valor === 'string' ? valor.trim() : '';
  return t ? t : undefined;
}

export function campanhaDaFonte(fonte = {}) {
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
