// Imports com extensão e sem dependências do app: este arquivo também roda direto no Node (scripts de dados).
import { extrairTamanhoProduto } from './tamanhoProduto.ts';

function normChave(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-');
}

export interface IdentidadeProduto {
  marca: string;
  /** Palavras do nome, sem acento, sem medidas e sem ligações (de, da, com...), em ordem alfabética. */
  palavras: string;
  /** Chave do tamanho ("200ml", "1000g", "12rolos"); vazio quando a loja não informa. */
  tamanho: string;
}

type CamposProduto = { nome: string; marca?: string | null; unidade?: string | null };

const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para', 'por', 'a', 'o', 'c', 'un', 'unidade', 'unidades']);
const SO_EMBALAGEM = /^(kg|g|gr|gramas?|ml|l|lt|litros?|quilos?|un|unid|unidades?|rolos?|metros?|m|x|pet|tp|pct|pacote|lata|garrafa|frasco|caixa|pack|pcte)$/;
const MEDIDAS = /(?:\d+\s*x\s*)?\d+(?:[.,]\d+)?\s*(?:kg|gramas?|gr|g|ml|litros?|lts?|l|un\.?|unid\.?|unidades?|rolos?|metros?|m)(?![a-zà-ú])/gi;

/** Marca, palavras do nome e tamanho: duas ofertas só são o mesmo produto se os três baterem. */
export function identidadeProduto(o: CamposProduto): IdentidadeProduto {
  const texto = o.nome.replace(/&#x27;|&#39;/g, "'").replace(MEDIDAS, ' ');
  const palavras = normChave(texto)
    .split('-')
    .filter((p) => p && !LIGACOES.has(p) && !SO_EMBALAGEM.test(p));
  const unicas = [...new Set(palavras)].sort();
  return {
    marca: o.marca?.trim() ? normChave(o.marca) : '',
    palavras: unicas.join(' '),
    tamanho: extrairTamanhoProduto(o.nome, o.unidade)?.chave ?? '',
  };
}

/**
 * Mesmo produto e mesmo tamanho. Sem isso a comparação "Também tem aqui" juntava, por exemplo,
 * leite de coco de 200 ml com qualquer outro leite. Na dúvida, não compara.
 */
export function mesmoProduto(a: IdentidadeProduto, b: IdentidadeProduto): boolean {
  if (!a.palavras || a.palavras !== b.palavras) return false;
  if (a.marca && b.marca && a.marca !== b.marca) return false;
  if (a.tamanho !== b.tamanho) return false;
  return true;
}
