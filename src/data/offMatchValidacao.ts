/**
 * Regras de confiança OFF — espelho de scripts/lib/validar-off-match.mjs (manter em sincronia).
 */
import { normChave, tokensProduto } from './chaveProduto';

const TIPOS_EMBALAGEM: [string, string[]][] = [
  ['long-neck', ['long', 'neck', 'longneck']],
  ['keg', ['keg', 'barril', 'chopp']],
  ['lata', ['lata', 'lt']],
  ['pet', ['pet', 'refpet']],
  ['garrafa', ['garrafa', 'vidro']],
  ['pote', ['pote', 'balde']],
  ['pacote', ['pacote', 'pack', 'sache', 'saquinho']],
  ['tp', ['tp', 'tetra', 'tetrapak', 'caixeta']],
  ['caixa', ['caixa', 'cx']],
];

const CORTE_KG = new Set([
  'picanha', 'alcatra', 'contrafile', 'maminha', 'fraldinha', 'acem', 'coxao', 'patinho', 'lagarto',
  'paleta', 'cupim', 'costela', 'file', 'moida', 'coxa', 'sobrecoxa', 'peito', 'asa', 'frango', 'ave',
  'peru', 'chester', 'linguica', 'salsicha', 'bacon', 'presunto', 'mortadela', 'salame', 'apresuntado',
  'fiambre', 'supreme', 'tender', 'pernil', 'lombo', 'bisteca', 'costelinha',
]);

const KG_GENERICO = new Set([
  'temperada', 'temperado', 'congelada', 'congelado', 'resfriado', 'resfriada', 'fresco', 'fresca',
  'peca', 'avulso', 'bandeja', 'fatiado', 'cozido', 'cocida', 'desossado', 'inteiro', 'tradicional',
  'premium', 'especial', 'light', 'zero',
]);

export function extrairQuantidade(texto: string): null | { valor: number; unidade: 'ml' | 'g' } {
  if (!texto) return null;
  const t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pack = t.match(/\b(?:pack|pct)\s*(\d+)\s*x\s*(\d+[,.]?\d*)\s*(ml|l|g|kg)\b/);
  if (pack) {
    const n = parseFloat(pack[2].replace(',', '.')) * parseInt(pack[1], 10);
    return normalizarUnidade(n, pack[3]);
  }
  const m = t.match(/(\d+[,.]?\d*)\s*(kg|g|ml|l)\b/);
  if (!m) return null;
  return normalizarUnidade(parseFloat(m[1].replace(',', '.')), m[2]);
}

function normalizarUnidade(valor: number, un: string): null | { valor: number; unidade: 'ml' | 'g' } {
  if (un === 'l') return { valor: valor * 1000, unidade: 'ml' };
  if (un === 'ml') return { valor, unidade: 'ml' };
  if (un === 'kg') return { valor: valor * 1000, unidade: 'g' };
  if (un === 'g') return { valor, unidade: 'g' };
  return null;
}

export function extrairTipoEmbalagem(texto: string): string | null {
  if (!texto) return null;
  const parts = normChave(texto).split('-');
  for (const [tipo, sinonimos] of TIPOS_EMBALAGEM) {
    for (const s of sinonimos) {
      const sy = s.split(/\s+/);
      if (sy.length > 1) {
        if (parts.includes(sy[0]) && parts.includes(sy[1])) return tipo;
      } else if (parts.some((p) => p === s)) return tipo;
    }
  }
  return null;
}

export function vendidoPorKg(nome: string, unidade?: string | null): boolean {
  const texto = `${nome} ${unidade ?? ''}`.toLowerCase();
  if (/\(\s*kg\s*\)|\/\s*kg\b|por\s+kg\b/.test(texto)) return true;
  if (/\bkg\b/.test((unidade ?? '').toLowerCase()) && !/\d/.test(unidade ?? '')) return true;
  return false;
}

export function cortesSignificativos(nome: string, marca?: string | null): string[] {
  const tokens = tokensProduto(nome, marca);
  const out: string[] = [];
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
  'menta', 'avela', 'max', 'diet', 'zero', 'light',
];

const FAMILIAS_PRODUTO: {
  id: string;
  inclui: string[];
  exigePo?: boolean;
}[] = [
  { id: 'achocolatado_po', inclui: ['achocolatado', 'nescau', 'toddy', 'ovomaltine'], exigePo: true },
  { id: 'cereal', inclui: ['cereal', 'matinal', 'flakes', 'sucrilhos', 'neston'] },
  { id: 'sorvete', inclui: ['sorvete', 'picole', 'picolete'] },
  { id: 'bebida_lactea', inclui: ['bebida lactea', 'lactea uht', 'bebida láctea'] },
  { id: 'cerveja', inclui: ['cerveja', 'chopp', 'chope'] },
];

function textoNorm(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function saboresDeclarados(texto: string): string[] {
  const t = normChave(texto);
  const out: string[] = [];
  for (const s of SABORES_ESPECIFICOS) {
    const n = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (t.includes(n)) out.push(n);
  }
  if (t.includes('max') && t.includes('cereal')) out.push('max');
  return [...new Set(out)];
}

export function saboresCompativeis(textoOferta: string, textoOff: string): boolean {
  const so = saboresDeclarados(textoOferta);
  const sf = saboresDeclarados(textoOff).filter((s) => s !== 'tradicional');
  if (so.length > 0) return so.every((s) => sf.includes(s) || normChave(textoOff).includes(s));
  if (sf.length === 0) return true;
  const offNorm = textoNorm(textoOff);
  const soGenericos = sf.filter((s) => s !== 'max');
  if (soGenericos.length === 0 && offNorm.includes('2.0')) return true;
  return false;
}

function familiaDetectada(texto: string, exigePo = false): string | null {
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

export function tipoProdutoCompativel(textoOferta: string, textoOff: string): boolean {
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

function quantidadeCompativel(
  qO: null | { valor: number; unidade: 'ml' | 'g' },
  qF: null | { valor: number; unidade: 'ml' | 'g' },
  modo: 'exato' | 'mesma_linha',
): boolean {
  if (!qO || !qF || qO.unidade !== qF.unidade) return true;
  const diff = Math.abs(qO.valor - qF.valor);
  const rel = diff / Math.max(qO.valor, qF.valor);
  if (modo === 'exato') return rel <= TOLERANCIA_EXATA_REL;
  const absTol = qO.unidade === 'g' ? TOLERANCIA_MESMA_LINHA_ABS_G : TOLERANCIA_MESMA_LINHA_ABS_ML;
  return rel <= TOLERANCIA_MESMA_LINHA_REL || diff <= absTol;
}

export function embalagemCompativel(
  textoOferta: string,
  textoOff: string,
  modo: 'exato' | 'mesma_linha' = 'exato',
): boolean {
  const qO = extrairQuantidade(textoOferta);
  const qF = extrairQuantidade(textoOff);
  if (!quantidadeCompativel(qO, qF, modo)) return false;
  const tO = extrairTipoEmbalagem(textoOferta);
  const tF = extrairTipoEmbalagem(textoOff);
  if (tO && tF && tO !== tF) return false;
  return true;
}

export function cortesKgCompativel(nomeOferta: string, marca: string | null | undefined, offNome: string): boolean {
  const cortes = cortesSignificativos(nomeOferta, marca);
  if (cortes.length === 0) return false;
  const alvo = normChave(offNome);
  return cortes.every((c) => alvo.includes(c));
}

export function validarMatchOff(
  oferta: { nome: string; marca?: string; unidade?: string },
  off: { product_name?: string; quantity?: string },
  opts: { modo?: 'exato' | 'mesma_linha' } = {},
): boolean {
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

export function classificarMatchOff(
  oferta: { nome: string; marca?: string; unidade?: string },
  off: { product_name?: string; quantity?: string },
): 'exato' | 'mesma_linha' | null {
  if (validarMatchOff(oferta, off, { modo: 'exato' })) return 'exato';
  if (validarMatchOff(oferta, off, { modo: 'mesma_linha' })) return 'mesma_linha';
  return null;
}