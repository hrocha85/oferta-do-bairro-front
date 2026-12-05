/**
 * Regras de confiança para match Open Food Facts (espelhar em src/data/offMatchValidacao.ts).
 */

import { normChave, tokensProduto } from './chave-produto.mjs';

const TIPOS_EMBALAGEM = [
  ['long-neck', ['long', 'neck', 'longneck']],
  ['keg', ['keg', 'barril', 'chopp']],
  ['lata', ['lata', 'lt']],
  ['garrafa', ['garrafa', 'pet', 'vidro', 'refpet']],
  ['pote', ['pote', 'balde']],
  ['pacote', ['pacote', 'pack', 'sache', 'saquinho']],
  ['tp', ['tp', 'tetra', 'tetrapak', 'caixeta']],
  ['caixa', ['caixa', 'cx']],
];

const CORTE_KG = new Set([
  'picanha', 'alcatra', 'contrafile', 'contrafilé', 'maminha', 'fraldinha', 'acem', 'peixinho',
  'coxao', 'patinho', 'lagarto', 'paleta', 'cupim', 'costela', 'file', 'filé', 'moida', 'moída',
  'coxa', 'sobrecoxa', 'peito', 'asa', 'frango', 'ave', 'aves', 'peru', 'chester', 'linguica',
  'linguiça', 'salsicha', 'bacon', 'presunto', 'mortadela', 'salame', 'apresuntado', 'fiambre',
  'mussarela', 'queijo', 'supreme', 'tender', 'chester', 'pernil', 'lombo', 'bisteca', 'costelinha',
]);

const KG_GENERICO = new Set([
  'temperada', 'temperado', 'congelada', 'congelado', 'resfriado', 'resfriada', 'fresco', 'fresca',
  'peca', 'peça', 'avulso', 'bandeja', 'fatiado', 'cozido', 'cocida', 'desossado', 'inteiro',
  'tradicional', 'premium', 'especial', 'light', 'zero',
]);

/** @returns {null | { valor: number, unidade: 'ml' | 'g' }} */
export function extrairQuantidade(texto) {
  if (!texto) return null;
  const t = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const pack = t.match(/\b(?:pack|pct)\s*(\d+)\s*x\s*(\d+[,.]?\d*)\s*(ml|l|g|kg)\b/);
  if (pack) {
    const n = parseFloat(pack[2].replace(',', '.')) * parseInt(pack[1], 10);
    return normalizarUnidade(n, pack[3]);
  }

  const m = t.match(/(\d+[,.]?\d*)\s*(kg|g|ml|l)\b/);
  if (!m) return null;
  return normalizarUnidade(parseFloat(m[1].replace(',', '.')), m[2]);
}

function normalizarUnidade(valor, un) {
  if (un === 'l') return { valor: valor * 1000, unidade: 'ml' };
  if (un === 'ml') return { valor, unidade: 'ml' };
  if (un === 'kg') return { valor: valor * 1000, unidade: 'g' };
  if (un === 'g') return { valor, unidade: 'g' };
  return null;
}

/** @returns {string | null} */
export function extrairTipoEmbalagem(texto) {
  if (!texto) return null;
  const t = normChave(texto).split('-');
  for (const [tipo, sinonimos] of TIPOS_EMBALAGEM) {
    for (const s of sinonimos) {
      const parts = s.split(/\s+/);
      if (parts.length > 1) {
        if (t.includes(parts[0]) && t.includes(parts[1])) return tipo;
      } else if (t.some((p) => p === s || p.includes(s))) return tipo;
    }
  }
  return null;
}

export function vendidoPorKg(nome, unidade) {
  const texto = `${nome} ${unidade ?? ''}`.toLowerCase();
  if (/\(\s*kg\s*\)|\/\s*kg\b|por\s+kg\b/.test(texto)) return true;
  if (/\bkg\b/.test((unidade ?? '').toLowerCase()) && !/\d/.test(unidade ?? '')) return true;
  return false;
}

/** Tokens de corte/produto significativos para venda por kg. */
export function cortesSignificativos(nome, marca) {
  const tokens = tokensProduto(nome, marca);
  const out = [];
  for (const raw of tokens) {
    const t = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (KG_GENERICO.has(t)) continue;
    if (CORTE_KG.has(t) || CORTE_KG.has(raw)) out.push(t);
  }
  return [...new Set(out)];
}

export function embalagemCompativel(textoOferta, textoOff) {
  const qO = extrairQuantidade(textoOferta);
  const qF = extrairQuantidade(textoOff);
  if (qO && qF && qO.unidade === qF.unidade) {
    const diff = Math.abs(qO.valor - qF.valor) / Math.max(qO.valor, qF.valor);
    if (diff > 0.1) return false;
  }

  const tO = extrairTipoEmbalagem(textoOferta);
  const tF = extrairTipoEmbalagem(textoOff);
  if (tO && tF && tO !== tF) return false;

  return true;
}

export function cortesKgCompativel(nomeOferta, marca, offNome) {
  const cortes = cortesSignificativos(nomeOferta, marca);
  if (cortes.length === 0) return false;
  const alvo = normChave(offNome);
  return cortes.every((c) => alvo.includes(c));
}

/**
 * Valida match OFF completo (marca já conferida antes).
 * @param {{ nome: string, marca?: string, unidade?: string }} oferta
 * @param {{ product_name?: string, quantity?: string }} off
 */
export function validarMatchOff(oferta, off) {
  const offTexto = `${off.product_name ?? ''} ${off.quantity ?? ''}`;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;

  if (!embalagemCompativel(ofertaTexto, offTexto)) return false;

  if (vendidoPorKg(oferta.nome, oferta.unidade)) {
    if (!cortesKgCompativel(oferta.nome, oferta.marca, off.product_name ?? '')) return false;
  }

  return true;
}

/** Revalida entrada já gravada (só nome OFF + texto inferido). */
export function validarMatchGravado(oferta, match) {
  return validarMatchOff(oferta, {
    product_name: match.offNome ?? '',
    quantity: '',
  });
}