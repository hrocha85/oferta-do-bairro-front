/**
 * Tamanho do produto (200 ml, 1,5 L, 500 g, 12 rolos...) lido do nome ou da embalagem informada pela loja.
 * Sem dependências: também é usado pelos scripts de dados (Node) e pela comparação entre lojas.
 */

export interface TamanhoProduto {
  /** Texto para mostrar ao usuário: "200 ml", "1,5 L", "5 x 160 g", "12 rolos", "por kg". */
  texto: string;
  /** Chave canônica para comparar tamanhos: "200ml", "1500ml", "1000g", "5x160g", "12rolos", "por-kg". */
  chave: string;
}

const NUM = '(\\d+(?:[.,]\\d+)?)';
const UNID_VOL_PESO = '(kg|quilos?|quilogramas?|gramas?|gr|g|ml|mililitros?|litros?|lts?|l)';

function numero(s: string): number {
  return Number(s.replace(',', '.'));
}

function fmt(n: number): string {
  const s = Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
  return s.replace('.', ',');
}

function dimensao(u: string): { dim: 'ml' | 'g'; fator: number; rotulo: string } {
  const x = u.toLowerCase();
  if (x === 'ml' || x.startsWith('mili')) return { dim: 'ml', fator: 1, rotulo: 'ml' };
  if (x === 'l' || x.startsWith('lt') || x.startsWith('litro')) return { dim: 'ml', fator: 1000, rotulo: 'L' };
  if (x === 'kg' || x.startsWith('quilo') || x.startsWith('kilo')) return { dim: 'g', fator: 1000, rotulo: 'kg' };
  return { dim: 'g', fator: 1, rotulo: 'g' };
}

function lerVolumePeso(t: string): TamanhoProduto | null {
  // Pacote de várias unidades: "5 x 160 g", "6x80g", "pack 4 x 500 ml"
  const multi = t.match(new RegExp(`\\b(\\d{1,3})\\s*x\\s*${NUM}\\s*${UNID_VOL_PESO}(?![a-zà-ú])`, 'i'));
  if (multi) {
    const q = Number(multi[1]);
    const v = numero(multi[2]!);
    const d = dimensao(multi[3]!);
    if (q > 1 && v > 0) {
      return { texto: `${q} x ${fmt(v)} ${d.rotulo}`, chave: `${q}x${Math.round(v * d.fator)}${d.dim}` };
    }
  }
  // Faixa de variantes: "350 ml/370 ml", "350–370 ml"
  const faixa = t.match(new RegExp(`(?<![\\d.,])${NUM}\\s*${UNID_VOL_PESO}?\\s*[/–-]\\s*${NUM}\\s*${UNID_VOL_PESO}(?![a-zà-ú])`, 'i'));
  if (faixa) {
    const d = dimensao(faixa[4]!);
    const a = numero(faixa[1]!);
    const b = numero(faixa[3]!);
    if (a > 0 && b > 0 && a !== b && (!faixa[2] || dimensao(faixa[2]).dim === d.dim)) {
      const [x, y] = a < b ? [a, b] : [b, a];
      return { texto: `${fmt(x)}–${fmt(y)} ${d.rotulo}`, chave: `${Math.round(x * d.fator)}-${Math.round(y * d.fator)}${d.dim}` };
    }
  }
  const m = t.match(new RegExp(`(?<![\\d.,])${NUM}\\s*${UNID_VOL_PESO}(?![a-zà-ú])`, 'i'));
  if (m) {
    const v = numero(m[1]!);
    const d = dimensao(m[2]!);
    if (v > 0) return { texto: `${fmt(v)} ${d.rotulo}`, chave: `${Math.round(v * d.fator)}${d.dim}` };
  }
  return null;
}

function lerContagem(t: string): TamanhoProduto | null {
  const r = t.match(/(?<![\d.,])(\d{1,4})\s*(rolos?)(?![a-zà-ú])/i);
  const mt = t.match(new RegExp(`(?<![\\d.,])${NUM}\\s*(metros?|m)(?![a-zà-ú])`, 'i'));
  if (r) {
    const n = Number(r[1]);
    const base = { texto: `${n} ${n === 1 ? 'rolo' : 'rolos'}`, chave: `${n}rolos` };
    if (mt) {
      const v = numero(mt[1]!);
      return { texto: `${base.texto} · ${fmt(v)} m`, chave: `${base.chave}-${Math.round(v)}m` };
    }
    return base;
  }
  const u =
    t.match(/(?<![\d.,])(\d{1,4})\s*(un\.?|unid\.?|unids\.?|und\.?|unidades?)(?![a-zà-ú])/i) ??
    t.match(/\b(?:com|c\/)\s*(\d{1,4})\s*(?:un\.?|unid\.?|unidades?)?\s*$/i);
  if (u) {
    const n = Number(u[1]);
    if (n > 1) return { texto: `${n} un`, chave: `${n}un` };
  }
  return null;
}

function vendidoPorQuilo(nome: string, unidade: string): boolean {
  const u = unidade.trim().toLowerCase();
  if (u === 'kg' || u === 'quilo' || u === 'preço por quilo na peça' || u === 'preco por quilo na peca') return true;
  return /\((?:preço por )?(?:kg|quilo)(?: na peça)?\)|\bpor (?:kg|quilo)\b|\(kg\)|\bkg$/i.test(nome.trim());
}

function limpar(s: string | null | undefined): string {
  return (s ?? '')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

/** "N/A", "unidade", "pacote", "kit" e afins não são tamanho. */
function unidadeSemTamanho(u: string): boolean {
  return !u || /^(n\/a|na|unidade|un|pacote|pct|kit|rolo|caixa|\s)$/i.test(u.trim());
}

/**
 * Lê o tamanho de uma oferta. O que a loja escreve no nome costuma ser mais confiável que o campo "unidade"
 * (a coleta do Varandas preenchia "200g" como padrão), por isso o nome vence quando traz medida.
 */
export function extrairTamanhoProduto(nome: string, unidade?: string | null): TamanhoProduto | null {
  const n = limpar(nome);
  const u = limpar(unidade);
  const dosNome = lerVolumePeso(n);
  const daEmbalagem = u ? lerVolumePeso(u) : null;
  if (dosNome || daEmbalagem) {
    if (dosNome && daEmbalagem && dosNome.chave !== daEmbalagem.chave) {
      // "Whey 23 g proteína" + embalagem "TP 250 ml", "Nescau LV 770 g PG 620 g": o nome cita porção ou promoção "leve/pague".
      if (/prote[ií]na|por\s+por[cç][aã]o|\bdose\b|\bLV\s*\d+.*\bPG\s*\d+/i.test(n)) return daEmbalagem;
    }
    return dosNome ?? daEmbalagem;
  }
  const contagem = lerContagem(n) ?? (!unidadeSemTamanho(u) ? lerContagem(u) : null);
  if (contagem) return contagem;
  const pacoteCom = u.match(/^(?:pacote|pct|caixa)\s+com\s+(\d{1,4})$/i);
  if (pacoteCom && /unidades?/i.test(n)) return { texto: `${Number(pacoteCom[1])} un`, chave: `${Number(pacoteCom[1])}un` };
  if (vendidoPorQuilo(n, u)) return { texto: 'por kg', chave: 'por-kg' };
  return null;
}

/** Duas ofertas são do mesmo tamanho? Sem tamanho em um dos lados não dá para afirmar: devolve false. */
export function mesmoTamanho(a: TamanhoProduto | null, b: TamanhoProduto | null): boolean {
  if (!a || !b) return false;
  return a.chave === b.chave;
}

export function tamanhoDaOferta(o: { nome: string; unidade?: string | null; tamanho?: string | null }): string | null {
  if (o.tamanho) return o.tamanho;
  return extrairTamanhoProduto(o.nome, o.unidade)?.texto ?? null;
}
