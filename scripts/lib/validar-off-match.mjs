/**
 * Regras de confiança para match Open Food Facts (espelhar em src/data/offMatchValidacao.ts).
 */

import { normChave, tokensProduto } from './chave-produto.mjs';
import { marcaOffEstrita } from './marca-off.mjs';

const TIPOS_EMBALAGEM = [
  ['long-neck', ['long', 'neck', 'longneck']],
  ['keg', ['keg', 'barril', 'chopp']],
  ['lata', ['lata']],
  ['pet', ['pet', 'refpet']],
  ['garrafa', ['garrafa', 'vidro']],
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

function unidadesEmbalagem(texto) {
  const t = textoNorm(texto);
  const pack = t.match(/\b(\d+)\s*x\s*\d+/);
  if (pack) return parseInt(pack[1], 10);
  if (/\b6\s*pack|pack\s*6|6\s*unidades|leve\s*6|pague\s*6/i.test(t)) return 6;
  if (/\b12\s*pack|pack\s*12/i.test(t)) return 12;
  if (/\bmultipack\b/.test(t)) return 6;
  return 1;
}

/** Oferta unitária não aceita multipack no OFF. */
export function embalagemMultipackCompativel(textoOferta, textoOff) {
  const uO = unidadesEmbalagem(textoOferta);
  const uF = unidadesEmbalagem(textoOff);
  if (uO <= 1 && uF > 1) return false;
  if (uO > 1 && uF > 1 && uO !== uF) return false;
  return true;
}

export function embalagemCompativel(textoOferta, textoOff, modo = 'exato') {
  const qO = extrairQuantidade(textoOferta);
  const qF = extrairQuantidade(textoOff);
  if (!quantidadeCompativel(qO, qF, modo)) return false;

  const tO = extrairTipoEmbalagem(textoOferta);
  const tF = extrairTipoEmbalagem(textoOff);
  if (tO && tF && tO !== tF) return false;
  if (!embalagemMultipackCompativel(textoOferta, textoOff)) return false;

  return true;
}

/** Substantivos que, se na oferta, devem aparecer no OFF. */
const SUBSTANTIVOS_TIPO = [
  'tilapia', 'tulipa', 'sardinha', 'salmao', 'camarao', 'camarão', 'bacalhau', 'pescada',
  'frango', 'galinha', 'peru', 'chester', 'carne', 'suino', 'suíno', 'bovina', 'bovino',
  'linguica', 'linguiça', 'toscana', 'calabresa', 'paio', 'mista', 'apresuntada', 'enroladinha',
  'cracker', 'crackers', 'maizena', 'recheado', 'plugados', 'plugado', 'wafer', 'bisnaguinha',
  'panelinha', 'panelinhas', 'empanado', 'nugget', 'nuggets', 'ketchup', 'mostarda', 'maionese',
  'refrigerante', 'cerveja', 'guarana', 'guaraná', 'cola', 'focus', 'energetico', 'energético',
  'maca', 'maçã', 'verde', 'panceta', 'filé', 'file', 'postas', 'posta',
];

const CONFLITOS_SUBSTANTIVO = [
  ['tilapia', 'frango'], ['tilapia', 'tulipa'], ['tilapia', 'galinha'],
  ['posta', 'frango'], ['postas', 'frango'], ['pescado', 'frango'],
  ['toscana', 'calabresa'], ['toscana', 'enroladinha'], ['calabresa', 'toscana'],
  ['cracker', 'recheado'], ['cracker', 'maizena'], ['cracker', 'plugados'],
  ['recheado', 'maizena'], ['recheado', 'plugados'], ['maizena', 'recheado'], ['maizena', 'plugados'],
  ['panelinha', 'empanado'], ['panelinhas', 'empanado'],
  ['ketchup', 'mostarda'], ['mostarda', 'ketchup'],
  ['original', 'zero'],
];

function partesNorm(texto) {
  return normChave(texto).split('-').filter(Boolean);
}

function contemSubstantivo(texto, palavra) {
  const p = normChave(palavra);
  const partes = partesNorm(texto);
  return partes.includes(p) || partes.some((x) => x.includes(p) || p.includes(x));
}

export function substantivosTipoCompativeis(textoOferta, textoOff) {
  const oferta = normChave(textoOferta);
  const off = normChave(textoOff);
  const exigidos = SUBSTANTIVOS_TIPO.filter((s) => contemSubstantivo(textoOferta, s));
  for (const e of exigidos) {
    const p = normChave(e);
    if (!off.includes(p) && !contemSubstantivo(textoOff, e)) return false;
  }
  for (const [a, b] of CONFLITOS_SUBSTANTIVO) {
    if (contemSubstantivo(textoOferta, a) && contemSubstantivo(textoOff, b) && !contemSubstantivo(textoOferta, b)) {
      return false;
    }
    if (contemSubstantivo(textoOferta, b) && contemSubstantivo(textoOff, a) && !contemSubstantivo(textoOferta, a)) {
      return false;
    }
  }
  if (contemSubstantivo(textoOferta, 'ketchup') && !contemSubstantivo(textoOferta, 'mostarda') && contemSubstantivo(textoOff, 'mostarda')) {
    return false;
  }
  if (contemSubstantivo(textoOferta, 'mostarda') && !contemSubstantivo(textoOferta, 'ketchup') && contemSubstantivo(textoOff, 'ketchup')) {
    return false;
  }
  return true;
}

export function classeVariante(texto) {
  const t = textoNorm(texto).replace(/\s+/g, ' ');
  if (/\bzero\b|sem\s*acucar|sem\s*a[cç]ucar|s\s*\/\s*acucar|s\/acucar|diet\b|sem\s*açúcar|sem\s*acucares/.test(t)) {
    return 'zero';
  }
  if (/\boriginal\b|tradicional\b|\bclassic\b/.test(t)) return 'original';
  return 'neutro';
}

function ofertaListaVariantes(texto) {
  return /\boriginal\s+ou\s+zero|\bzero\s+ou\s+original|\bcom\s+ou\s+sem\b|\boriginal\/zero/i.test(textoNorm(texto));
}

export function ofertaVagaSabores(texto) {
  return /vários sabores|varios sabores|diversos sabores|várias fragr|varios tipos|diversos sabores/i.test(
    textoNorm(texto),
  );
}

function linhaBiscoito(texto) {
  const t = normChave(texto);
  if (t.includes('recheado')) return 'recheado';
  if (t.includes('maizena')) return 'maizena';
  if (t.includes('cracker') || t.includes('crackers') || t.includes('cream')) return 'cracker';
  if (t.includes('plugados') || t.includes('plugado')) return 'plugados';
  if (t.includes('wafer')) return 'wafer';
  return null;
}

export function variantesCompativeis(textoOferta, textoOff) {
  const co = classeVariante(textoOferta);
  const cf = classeVariante(textoOff);
  const lista = ofertaListaVariantes(textoOferta);

  if (lista) {
    if (co === 'neutro' && cf !== 'zero' && cf !== 'original' && cf !== 'neutro') return false;
    if (cf === 'zero' || cf === 'original') return true;
  }

  if (co === 'zero' && cf === 'original') return false;
  if (co === 'original' && cf === 'zero') return false;
  if (co === 'zero' && cf !== 'zero' && cf !== 'neutro') return false;
  if (co === 'original' && cf === 'zero') return false;
  if (co === 'neutro' && cf === 'zero' && !contemSubstantivo(textoOferta, 'zero')) {
    if (contemSubstantivo(textoOferta, 'coca') || contemSubstantivo(textoOferta, 'refrigerante')) return false;
  }

  const so = saboresDeclarados(textoOferta);
  if (so.length > 0 && !saboresCompativeis(textoOferta, textoOff)) return false;

  if (ofertaVagaSabores(textoOferta)) {
    const lo = linhaBiscoito(textoOferta);
    const lf = linhaBiscoito(textoOff);
    if (lo && lf && lo !== lf) return false;
  }

  return true;
}

export function quantidadeOffAceitavel(off, oferta) {
  const q = String(off.quantity ?? '').trim();
  if (q && q.toLowerCase() !== 'none' && /\d/.test(q)) return true;
  const nome = String(off.product_name ?? '').trim();
  if (nome.length >= 28) return true;
  const blob = normChave(`${nome} ${oferta.marca ?? ''}`);
  const tipo = SUBSTANTIVOS_TIPO.filter((s) => blob.includes(normChave(s))).length;
  return tipo >= 2 && nome.length >= 18;
}

export function cortesKgCompativel(nomeOferta, marca, offNome) {
  const cortes = cortesSignificativos(nomeOferta, marca);
  if (cortes.length === 0) return false;
  const alvo = normChave(offNome);
  return cortes.every((c) => alvo.includes(c));
}

function nucleoValido(oferta, off, modo) {
  const offTexto = `${off.product_name ?? ''} ${off.quantity ?? ''}`;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;
  if (!marcaOffEstrita(oferta.marca ?? '', off)) return false;
  if (!quantidadeOffAceitavel(off, oferta)) return false;
  if (!tipoProdutoCompativel(ofertaTexto, offTexto)) return false;
  if (!substantivosTipoCompativeis(ofertaTexto, offTexto)) return false;
  if (!variantesCompativeis(ofertaTexto, offTexto)) return false;
  if (!embalagemCompativel(ofertaTexto, offTexto, modo)) return false;
  if (vendidoPorKg(oferta.nome, oferta.unidade)) {
    if (!cortesKgCompativel(oferta.nome, oferta.marca, off.product_name ?? '')) return false;
  }
  return true;
}

/**
 * Valida match OFF completo.
 * @param {{ nome: string, marca?: string, unidade?: string }} oferta
 * @param {{ product_name?: string, quantity?: string, brands?: string }} off
 * @param {{ modo?: 'exato' | 'mesma_linha' }} [opts]
 */
export function validarMatchOff(oferta, off, opts = {}) {
  const modo = opts.modo ?? 'exato';
  return nucleoValido(oferta, off, modo);
}

function deveRevisar(oferta, off, motivo) {
  if (!motivo) return false;
  if (motivo === 'mesma_linha') return true;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;
  const offTexto = `${off.product_name ?? ''} ${off.quantity ?? ''}`;
  if (ofertaVagaSabores(ofertaTexto)) return true;
  if (ofertaListaVariantes(ofertaTexto)) return true;
  const qO = extrairQuantidade(ofertaTexto);
  const qF = extrairQuantidade(offTexto);
  if (qO && qF && qO.unidade === qF.unidade) {
    const rel = Math.abs(qO.valor - qF.valor) / Math.max(qO.valor, qF.valor);
    if (rel > 0.05) return true;
  }
  const nome = String(off.product_name ?? '').trim();
  if (nome.length < 16) return true;
  return false;
}

/**
 * @returns {{ motivo: 'exato'|'mesma_linha'|null, revisar: boolean }}
 */
export function avaliarMatchOff(oferta, off) {
  if (!nucleoValido(oferta, off, 'exato')) {
    if (!nucleoValido(oferta, off, 'mesma_linha')) {
      return { motivo: null, revisar: false };
    }
    const motivo = 'mesma_linha';
    return { motivo, revisar: deveRevisar(oferta, off, motivo) };
  }
  const motivo = 'exato';
  return { motivo, revisar: deveRevisar(oferta, off, motivo) };
}

/** Tenta match exato e, se falhar, mesma linha (só tamanho). */
export function classificarMatchOff(oferta, off) {
  const r = avaliarMatchOff(oferta, off);
  if (!r.motivo || r.revisar) return null;
  return r.motivo;
}

/** Revalida entrada já gravada (só nome OFF + texto inferido). */
export function validarMatchGravado(oferta, match) {
  return validarMatchOff(oferta, {
    product_name: match.offNome ?? '',
    quantity: '',
  });
}