/** Aliases de marca da oferta → tokens aceitos no nome/marca OFF (evita import circular). */
import { normChave, tokensProduto } from './chave-produto.mjs';

export const MARCA_TAGS_OFF = {
  nestle: ['nestle', 'nescau', 'nespresso', 'garoto', 'mucilon'],
  'nescau-nestle': ['nescau', 'nestle'],
  nescau: ['nescau', 'nestle'],
  piracanjuba: ['piracanjuba'],
  sadia: ['sadia'],
  seara: ['seara'],
  perdigao: ['perdigao'],
  qualy: ['qualy'],
  ype: ['ype'],
  omo: ['omo'],
  'coca-cola': ['coca-cola', 'cocacola', 'coca'],
  pilao: ['pilao'],
  camil: ['camil'],
  'tio-joao': ['tio-joao', 'tiojoao'],
  uniao: ['uniao'],
  italac: ['italac'],
  fort: ['fort'],
  assai: ['assai'],
  copacol: ['copacol'],
  aurora: ['aurora'],
  adria: ['adria'],
  bauducco: ['bauducco'],
  tnt: ['tnt'],
  yopro: ['yopro', 'danone'],
  bold: ['bold'],
  divine: ['divine'],
  fleischmann: ['fleischmann', 'fleischman'],
};

/** Marcas que nunca devem aparecer no OFF se não estão na oferta. */
const MARCAS_ESTRANHAS = ['matte', 'leao', 'leon', 'havanna', 'gran', 'finale'];

export function tokensMarcaPermitidos(marcaOferta) {
  const m = normChave(marcaOferta ?? '');
  const tags = MARCA_TAGS_OFF[m] ?? MARCA_TAGS_OFF[m.split('-')[0]] ?? [];
  const base = tokensProduto('', marcaOferta ?? '');
  return [...new Set([...base, ...tags.map((t) => normChave(t)).filter(Boolean)])].filter((t) => t.length > 2);
}

function partesTexto(texto) {
  return normChave(texto ?? '').split('-').filter((p) => p.length > 1);
}

function tokenNoTexto(token, textoNorm, partes) {
  if (!token || token.length < 3) return false;
  if (partes.includes(token)) return true;
  return partes.some((p) => p === token || (token.length >= 4 && p.includes(token)));
}

/**
 * Marca da oferta deve constar em brands ou product_name do OFF;
 * rejeita marcas dominantes estranhas (Matte Leão, Havanna, etc.).
 */
export function marcaOffEstrita(marcaOferta, off) {
  if (!marcaOferta?.trim()) return false;
  const brands = String(off.brands ?? off.marca ?? '');
  const nome = String(off.product_name ?? '');
  const blob = normChave(`${brands} ${nome}`);
  const partes = partesTexto(blob);
  const permitidos = tokensMarcaPermitidos(marcaOferta);
  if (!permitidos.some((t) => tokenNoTexto(t, blob, partes))) return false;

  const brandsNorm = normChave(brands);
  for (const estranha of MARCAS_ESTRANHAS) {
    if (!brandsNorm.includes(estranha) && !blob.includes(estranha)) continue;
    if (permitidos.some((p) => estranha.includes(p) || p.includes(estranha))) continue;
    return false;
  }
  return true;
}