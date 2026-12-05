/**
 * Fotos WebP geradas por IA (public/img/) por nome exato do item — hortifrúti e cortes avulsos.
 * Ordem: regras mais específicas primeiro; nunca combinar item A com imagem de item B.
 */
import { normChave } from './chaveProduto';

export interface ImagemGeradaResolvida {
  src: string;
  slug: string;
}

/** Slug → caminho público (fotos de produto em public/img/, exceto lojas/onboarding/cat-*). */
export const IMAGENS_GERADAS_PRODUTO: Record<string, string> = {
  'alface-crespa': '/img/alface-crespa.webp',
  'banana-prata': '/img/banana-prata.webp',
  'batata-kg': '/img/batata-kg.webp',
  'tomate-kg': '/img/tomate-kg.webp',
  'laranja-pera': '/img/laranja-pera.webp',
  'carne-moida': '/img/carne-moida.webp',
  'peito-frango': '/img/peito-frango.webp',
};

type RegraImagemGerada = {
  slug: keyof typeof IMAGENS_GERADAS_PRODUTO;
  todas: string[];
  nao?: string[];
  categorias: ('hortifruti' | 'acougue')[];
};

const REGRAS_IMAGEM_GERADA: RegraImagemGerada[] = [
  { slug: 'alface-crespa', todas: ['alface', 'crespa'], categorias: ['hortifruti'] },
  { slug: 'banana-prata', todas: ['banana', 'prata'], categorias: ['hortifruti'] },
  { slug: 'laranja-pera', todas: ['laranja', 'pera'], categorias: ['hortifruti'] },
  { slug: 'batata-kg', todas: ['batata'], nao: ['doce', 'baroa', 'inglesa', 'palha', 'frita'], categorias: ['hortifruti'] },
  { slug: 'tomate-kg', todas: ['tomate'], nao: ['pure', 'polpa', 'molho'], categorias: ['hortifruti'] },
  { slug: 'carne-moida', todas: ['carne', 'moida'], categorias: ['acougue'] },
  { slug: 'carne-moida', todas: ['carne', 'moída'], categorias: ['acougue'] },
  { slug: 'peito-frango', todas: ['peito', 'frango'], categorias: ['acougue'] },
];

/** Palavras de hortifrúti (evita depender só de categoriaIlustracao — ex.: “tomate” contém “mate”). */
const PALAVRAS_HORTIFRUTI = [
  'tomate', 'alface', 'banana', 'batata', 'laranja', 'mamao', 'mamão', 'cebola', 'cenoura', 'couve',
  'melancia', 'morango', 'uva', 'pera', 'maca', 'maçã', 'limao', 'limão', 'abacaxi', 'ovo', 'ovos',
];

function textoItem(nome: string, marca?: string | null): string {
  return normChave(`${nome} ${marca ?? ''}`);
}

function categoriaItem(nome: string, marca?: string | null): 'hortifruti' | 'acougue' | null {
  const texto = textoItem(nome, marca);
  if (PALAVRAS_HORTIFRUTI.some((k) => texto.includes(normChave(k)))) return 'hortifruti';
  if (!marca?.trim() && /\bcarne|frango|peito|acém|acem|picanha|costela/.test(texto.replace(/-/g, ' '))) {
    return 'acougue';
  }
  return null;
}

function regraBate(regra: RegraImagemGerada, texto: string, cat: 'hortifruti' | 'acougue'): boolean {
  if (!regra.categorias.includes(cat)) return false;
  if (!regra.todas.every((t) => texto.includes(normChave(t)))) return false;
  if (regra.nao?.some((t) => texto.includes(normChave(t)))) return false;
  return true;
}

export function resolverImagemGerada(nome: string, marca?: string | null): ImagemGeradaResolvida | null {
  const cat = categoriaItem(nome, marca);
  if (!cat) return null;
  if (cat === 'acougue' && marca?.trim()) return null;

  const texto = textoItem(nome, marca);
  for (const regra of REGRAS_IMAGEM_GERADA) {
    if (regraBate(regra, texto, cat)) {
      const src = IMAGENS_GERADAS_PRODUTO[regra.slug];
      if (src) return { src, slug: regra.slug };
    }
  }
  return null;
}

/** Lista estática de arquivos WebP de produto (para relatórios). */
export function listarImagensGeradasProduto(): string[] {
  return Object.entries(IMAGENS_GERADAS_PRODUTO).map(([slug, src]) => `${slug} → ${src}`);
}