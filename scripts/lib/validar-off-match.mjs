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
      } else if (t.some((p) => p === s)) return tipo;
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

const TOLERANCIA_EXATA_REL = 0.1;
const TOLERANCIA_MESMA_LINHA_REL = 0.2;
const TOLERANCIA_MESMA_LINHA_ABS_G = 80;
const TOLERANCIA_MESMA_LINHA_ABS_ML = 100;

const SABORES_ESPECIFICOS = [
  'intense', 'branco', 'canela', 'morango', 'baunilha', 'limao', 'maracuja', 'uva', 'coco',
  'menta', 'avela', 'avelã', 'max', 'diet', 'zero', 'light',
];

/** Famílias exclusivas: se a oferta indica uma, o OFF não pode indicar outra. */
const FAMILIAS_PRODUTO = [
  { id: 'achocolatado_po', inclui: ['achocolatado', 'nescau', 'toddy', 'ovomaltine'], exigePo: true },
  { id: 'cereal', inclui: ['cereal', 'matinal', 'flakes', 'sucrilhos', 'neston'] },
  { id: 'sorvete', inclui: ['sorvete', 'picole', 'picolete'] },
  { id: 'bebida_lactea', inclui: ['bebida lactea', 'lactea uht', 'bebida láctea'] },
  { id: 'cerveja', inclui: ['cerveja', 'chopp', 'chope'] },
];

function textoNorm(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function saboresDeclarados(texto) {
  const t = normChave(texto);
  const out = [];
  for (const s of SABORES_ESPECIFICOS) {
    const n = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (t.includes(n)) out.push(n);
  }
  if (t.includes('max') && t.includes('cereal')) out.push('max');
  return [...new Set(out)];
}

/** Sabores e variantes devem bater; oferta genérica rejeita sabor explícito no OFF. */
export function saboresCompativeis(textoOferta, textoOff) {
  const so = saboresDeclarados(textoOferta);
  const sf = saboresDeclarados(textoOff).filter((s) => s !== 'tradicional');
  if (so.length > 0) return so.every((s) => sf.includes(s) || normChave(textoOff).includes(s));
  if (sf.length === 0) return true;
  // linha "2.0" sem sabor extra é aceitável para achocolatado genérico
  const offNorm = textoNorm(textoOff);
  const soGenericos = sf.filter((s) => s !== 'max');
  if (soGenericos.length === 0 && offNorm.includes('2.0')) return true;
  return false;
}

function familiaDetectada(texto, exigePo = false) {
  const t = textoNorm(texto).replace(/\s+/g, ' ');
  for (const fam of FAMILIAS_PRODUTO) {
    if (!fam.inclui.some((k) => t.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) continue;
    if (fam.exigePo && !/\b(em )?po\b|\bpó\b|\bpo\b/.test(t) && !t.includes('achocolatado')) continue;
    if (fam.id === 'achocolatado_po' && (t.includes('cereal') || t.includes('matinal'))) continue;
    return fam.id;
  }
  if (exigePo && /\bachocolatado\b/.test(t) && /\bpo\b|\bpó\b/.test(t)) return 'achocolatado_po';
  return null;
}

/** Rejeita trocas gritantes (ex.: pó vs cereal, pó vs sorvete). */
export function tipoProdutoCompativel(textoOferta, textoOff) {
  const fo = familiaDetectada(textoOferta, true);
  const ff = familiaDetectada(textoOff, true);
  if (fo && ff && fo !== ff) return false;
  const tOff = textoNorm(textoOff);
  const tOf = textoNorm(textoOferta);
  if (fo === 'achocolatado_po') {
    if (tOff.includes('cereal') || tOff.includes('matinal') || tOff.includes('sorvete')) return false;
    if (tOff.includes('bebida') && tOff.includes('lactea') && !tOf.includes('bebida')) return false;
  }
  if (tOf.includes('cerveja') && !tOff.includes('cerveja') && !tOff.includes('chopp')) return false;
  return true;
}

function quantidadeCompativel(qO, qF, modo) {
  if (!qO || !qF || qO.unidade !== qF.unidade) return true;
  const diff = Math.abs(qO.valor - qF.valor);
  const rel = diff / Math.max(qO.valor, qF.valor);
  if (modo === 'exato') return rel <= TOLERANCIA_EXATA_REL;
  const absTol = qO.unidade === 'g' ? TOLERANCIA_MESMA_LINHA_ABS_G : TOLERANCIA_MESMA_LINHA_ABS_ML;
  return rel <= TOLERANCIA_MESMA_LINHA_REL || diff <= absTol;
}

export function embalagemCompativel(textoOferta, textoOff, modo = 'exato') {
  const qO = extrairQuantidade(textoOferta);
  const qF = extrairQuantidade(textoOff);
  if (!quantidadeCompativel(qO, qF, modo)) return false;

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
 * @param {{ modo?: 'exato' | 'mesma_linha' }} [opts]
 */
export function validarMatchOff(oferta, off, opts = {}) {
  const modo = opts.modo ?? 'exato';
  const offTexto = `${off.product_name ?? ''} ${off.quantity ?? ''}`;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;

  if (!tipoProdutoCompativel(ofertaTexto, offTexto)) return false;
  if (!saboresCompativeis(ofertaTexto, offTexto)) return false;
  if (!embalagemCompativel(ofertaTexto, offTexto, modo)) return false;

  if (vendidoPorKg(oferta.nome, oferta.unidade)) {
    if (!cortesKgCompativel(oferta.nome, oferta.marca, off.product_name ?? '')) return false;
  }

  return true;
}

/** Tenta match exato e, se falhar, mesma linha (embalagem igual, tamanho próximo). */
export function classificarMatchOff(oferta, off) {
  if (validarMatchOff(oferta, off, { modo: 'exato' })) return 'exato';
  if (validarMatchOff(oferta, off, { modo: 'mesma_linha' })) return 'mesma_linha';
  return null;
}

/** Revalida entrada já gravada (só nome OFF + texto inferido). */
export function validarMatchGravado(oferta, match) {
  return validarMatchOff(oferta, {
    product_name: match.offNome ?? '',
    quantity: '',
  });
}