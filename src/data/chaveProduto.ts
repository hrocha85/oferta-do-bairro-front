/** Chave estável para imagem de produto (OFF + imagens.json), independente da loja. */
export function chaveProdutoImagem(nome: string, marca?: string | null): string {
  const n = normChave(nome);
  const m = marca?.trim() ? normChave(marca) : '';
  return m ? `${m}::${n}` : n;
}

export function normChave(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-');
}

const PARAR = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para', 'por', 'sem', 'ao', 'a', 'o', 'os', 'as',
  'um', 'uma', 'kg', 'g', 'ml', 'l', 'un', 'unidade', 'pack', 'pct', 'promocional', 'promocao', 'varias',
  'variadas', 'fragrancias', 'fragancia', 'tamanhos', 'tamanho', 'diversos', 'diverso', 'tipos', 'tipo',
]);

/** Tokens significativos do nome do produto (para busca e match OFF). */
export function tokensProduto(nome: string, marca?: string | null): string[] {
  const raw = `${marca ?? ''} ${nome}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[(),.;:/\\"']/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !PARAR.has(t));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of raw) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

/** Extrai quantidade (ex.: 500g, 2l, 1,6kg) do texto da oferta. */
export function extrairTamanho(nome: string, unidade?: string | null): string | null {
  const texto = `${nome} ${unidade ?? ''}`.toLowerCase();
  const m =
    texto.match(/(\d+[,.]?\d*)\s*(kg|g|l|ml)\b/) ??
    texto.match(/\b(pack|pct)\s*(\d+)\s*x\s*(\d+[,.]?\d*)\s*(ml|g|l)\b/);
  if (!m) return null;
  if (m[0].includes('x')) return m[0].replace(/\s+/g, '');
  return `${m[1].replace(',', '.')}${m[2]}`;
}