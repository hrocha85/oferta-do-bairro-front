import type { ArtName } from '../art/art';
import { normChave, tokensProduto } from './chaveProduto';

export type CategoriaIlustracao =
  | 'bebidas-laticinios'
  | 'bebidas'
  | 'bebidas-alcoolicas'
  | 'carnes'
  | 'hortifruti'
  | 'padaria'
  | 'mercearia-graos'
  | 'massas'
  | 'higiene'
  | 'limpeza'
  | 'frios'
  | 'congelados'
  | 'doces-biscoitos'
  | 'cafe'
  | 'oleos'
  | 'pet'
  | 'bebe'
  | 'produto';

type Regra = { cat: CategoriaIlustracao; chaves: string[] };

/** Ordem: regras mais específicas primeiro. */
const REGRAS: Regra[] = [
  { cat: 'bebidas-alcoolicas', chaves: ['cerveja', 'vinho', 'vodka', 'whisky', 'champagne', 'espumante', 'cachaca', 'gin', 'destilado', 'alcoolica', 'alcoolico', 'aguardente', 'licor', 'tequila', 'chopp', 'chope', 'leonoff', 'smirnoff', 'beats', 'keep cooler', 'cabare', 'pitu'] },
  // Molhos/cremes culinários: antes de hortifrúti ("molho de tomate") e de laticínios.
  { cat: 'produto', chaves: ['molho', 'extrato', 'ketchup', 'maionese', 'chantilly', 'panettone', 'creme culinario'] },
  { cat: 'bebidas-laticinios', chaves: ['toddynho', 'achocolatado', 'chocotynho', 'chocolate', 'iogurte', 'yogurte', 'leite', 'whey', 'danone', 'danoninho', 'activia', 'bebida lactea', 'lactea', 'nescau', 'toddy'] },
  { cat: 'bebidas', chaves: ['bebida', 'refrigerante', 'coca', 'pepsi', 'guarana', 'agua', 'agua mineral', 'suco', 'isotonico', 'energetico', 'cha', 'cafe pronto', 'mate'] },
  { cat: 'cafe', chaves: ['cafe', 'café', 'cappuccino', 'capsula', 'capsulas', 'nespresso', 'dolce gusto'] },
  { cat: 'massas', chaves: ['macarrao', 'macarrão', 'espaguete', 'penne', 'lasanha', 'instantaneo', 'instantâneo', 'miojo', 'nissin', 'parafuso', 'fidelinho'] },
  { cat: 'mercearia-graos', chaves: ['arroz', 'feijao', 'feijão', 'farinha', 'aveia', 'granola', 'milho', 'cereal', 'trigo', 'lentilha', 'grao', 'grão'] },
  { cat: 'oleos', chaves: ['azeite', 'oleo', 'óleo', 'milho liquido'] },
  { cat: 'doces-biscoitos', chaves: ['biscoito', 'bolacha', 'wafer', 'chocolate', 'bombom', 'doce', 'pirulito', 'balas', 'goma', 'pudim', 'gelatina'] },
  { cat: 'padaria', chaves: ['pao', 'pão', 'bisnaguinha', 'bolo', 'torrada', 'rosquinha'] },
  { cat: 'higiene', chaves: ['sabonete', 'shampoo', 'condicionador', 'pasta dental', 'escova', 'desodorante', 'absorvente', 'fralda', 'papel higienico', 'higiênico', 'creme dental', 'barbear', 'aparelho'] },
  { cat: 'limpeza', chaves: ['detergente', 'sabao', 'sabão', 'amaciante', 'alvejante', 'desinfetante', 'limpa', 'lustra', 'esponja', 'agua sanitaria', 'sanitaria', 'multiuso', 'limpeza'] },
  { cat: 'carnes', chaves: ['carne', 'bovino', 'bovina', 'contrafile', 'ave', 'peru', 'chester', 'picanha', 'alcatra', 'frango', 'peito', 'coxa', 'sobrecoxa', 'linguica', 'linguiça', 'salsicha', 'bacon', 'costela', 'file', 'filé', 'moída', 'moida', 'porco', 'suino', 'suíno'] },
  { cat: 'hortifruti', chaves: ['banana', 'tomate', 'alface', 'batata', 'cebola', 'laranja', 'maca', 'maçã', 'limao', 'limão', 'mamao', 'mamão', 'cenoura', 'couve', 'melancia', 'abacaxi', 'uva', 'pera', 'morango', 'hortifruti', 'verdura', 'legume', 'fruta'] },
  { cat: 'frios', chaves: ['queijo', 'presunto', 'mortadela', 'salame', 'mussarela', 'requeijao', 'requeijão', 'fiambre', 'apresuntado'] },
  { cat: 'congelados', chaves: ['congelado', 'sorvete', 'picole', 'picolé', 'hamburguer', 'hambúrguer', 'nuggets', 'polpa'] },
  { cat: 'pet', chaves: ['racao', 'ração', 'petisco', 'gato', 'cachorro', 'whiskas', 'pedigree'] },
  { cat: 'bebe', chaves: ['bebe', 'bebê', 'infantil', 'mamypoko', 'pampers', 'huggies'] },
];

export const artePorCategoriaIlustracao: Record<CategoriaIlustracao, ArtName> = {
  'bebidas-laticinios': 'bebida',
  bebidas: 'bebida',
  'bebidas-alcoolicas': 'bebida',
  carnes: 'acougue',
  hortifruti: 'hortifruti',
  padaria: 'produto',
  'mercearia-graos': 'rice',
  massas: 'massa',
  higiene: 'higieneProd',
  limpeza: 'limpeza',
  frios: 'acougue',
  congelados: 'chicken',
  'doces-biscoitos': 'produto',
  cafe: 'coffeeSmall',
  oleos: 'produto',
  pet: 'produto',
  bebe: 'produto',
  produto: 'produto',
};

/** Ícones com aparência “genérica” de categoria — exibem selo “Imagem ilustrativa”. */
const ICONE_GENERICO = new Set<CategoriaIlustracao>([
  'bebidas',
  'bebidas-alcoolicas',
  'padaria',
  'doces-biscoitos',
  'oleos',
  'pet',
  'bebe',
  'produto',
]);

export interface ResultadoCategoriaIlustracao {
  categoria: CategoriaIlustracao;
  arte: ArtName;
  confiante: boolean;
  generico: boolean;
}

function textoParaMatch(nome: string, marca?: string | null): string {
  return normChave(`${marca ?? ''} ${nome}`).replace(/-/g, ' ');
}

export function inferirCategoriaIlustracao(nome: string, marca?: string | null): ResultadoCategoriaIlustracao {
  // Compara por palavra inteira (evita "gin" em "original", "pera" em "operação", "cha" em "chantilly"...).
  const texto = ` ${textoParaMatch(nome, marca)} `;
  const tokens = new Set(tokensProduto(nome, marca));

  for (const regra of REGRAS) {
    for (const ch of regra.chaves) {
      const frase = normChave(ch).replace(/-/g, ' ');
      if (!frase) continue;
      if (texto.includes(` ${frase} `)) return pack(regra.cat, true);
      if (!frase.includes(' ') && tokens.has(frase)) return pack(regra.cat, true);
    }
  }
  return pack('produto', false);
}

function pack(cat: CategoriaIlustracao, confiante: boolean): ResultadoCategoriaIlustracao {
  const arte = artePorCategoriaIlustracao[cat];
  const generico = !confiante || ICONE_GENERICO.has(cat);
  return { categoria: cat, arte, confiante, generico };
}