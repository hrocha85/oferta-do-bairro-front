/** Espelho de src/data/chaveProduto.ts — manter em sincronia. */

const PARAR = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para', 'por', 'sem', 'ao', 'a', 'o', 'os', 'as',
  'um', 'uma', 'kg', 'g', 'ml', 'l', 'un', 'unidade', 'pack', 'pct', 'promocional', 'promocao', 'varias',
  'variadas', 'fragrancias', 'fragancia', 'tamanhos', 'tamanho', 'diversos', 'diverso', 'tipos', 'tipo',
]);

export function normChave(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-');
}

export function chaveProdutoImagem(nome, marca) {
  const n = normChave(nome);
  const m = marca?.trim() ? normChave(marca) : '';
  return m ? `${m}::${n}` : n;
}

export function tokensProduto(nome, marca) {
  const raw = `${marca ?? ''} ${nome}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[(),.;:/\\"']/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !PARAR.has(t));
  const seen = new Set();
  const out = [];
  for (const t of raw) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

export function extrairTamanho(nome, unidade) {
  const texto = `${nome} ${unidade ?? ''}`.toLowerCase();
  const m =
    texto.match(/(\d+[,.]?\d*)\s*(kg|g|l|ml)\b/) ??
    texto.match(/\b(pack|pct)\s*(\d+)\s*x\s*(\d+[,.]?\d*)\s*(ml|g|l)\b/);
  if (!m) return null;
  if (m[0].includes('x')) return m[0].replace(/\s+/g, '');
  return `${m[1].replace(',', '.')}${m[2]}`;
}