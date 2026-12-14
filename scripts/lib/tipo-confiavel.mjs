/**
 * Trava de segurança das ilustrações por tipo: o classificador por texto (tipos-ilustracao-catalogo.mjs) casa trechos
 * soltos ("lata" dentro de "achocolatado", "multi" em "Ultimate"...). Aqui o tipo só vale se a PRIMEIRA palavra do nome
 * (o produto em si) combina com a ilustração. Na dúvida devolve 'produto-generico' (ilustração neutra), nunca um produto errado.
 */
import { DEFINICOES_TIPOS } from './tipos-ilustracao-catalogo.mjs';

const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'em', 'e', 'a', 'o', 'para', 'ao']);

export function palavrasDoNome(nome) {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&#x27;|&amp;/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !LIGACOES.has(p));
}

const inicia = (p, ...alvos) => alvos.includes(p[0]);
const tem = (p, ...alvos) => alvos.some((a) => p.includes(a));

/** slug → (palavras do nome) => boolean. Vale só para os tipos com ilustração publicada em public/img/ia. */
const REGRAS = {
  'absorvente-pacote': (p) => inicia(p, 'absorvente'),
  'acucar-pacote-1kg': (p) => inicia(p, 'acucar'),
  'amaciante-frasco': (p) => inicia(p, 'amaciante'),
  'aparelho-barbear-descartavel': (p) => p.slice(0, 3).some((x) => x.startsWith('barbea')),
  'apresuntado-fatiado': (p) => inicia(p, 'apresuntado'),
  'arroz-pacote-1kg': (p) => inicia(p, 'arroz') && !tem(p, 'festa', 'passas'),
  'azeite-vidro': (p) => inicia(p, 'azeite'),
  'bacon-pacote': (p) => inicia(p, 'bacon'),
  batata: (p) => inicia(p, 'batata') && !tem(p, 'assada', 'frita', 'palha', 'doce'),
  'biscoito-recheado-pacote': (p) => inicia(p, 'biscoito', 'bolacha') && p.slice(0, 3).includes('recheado'),
  'cachaca-garrafa': (p) => inicia(p, 'cachaca'),
  'cafe-torra-moida-pacote': (p) => p.slice(0, 2).includes('cafe') && !tem(p, 'capsula', 'capsulas', 'soluvel', 'capuccino', 'cappuccino'),
  'camarão-congelado': (p) => inicia(p, 'camarao'),
  'cerveja-lata': (p) => inicia(p, 'cerveja'),
  'cerveja-long-neck': (p) => inicia(p, 'cerveja'),
  'cesta-natal': (p) => inicia(p, 'cesta'),
  'chocolate-barra': (p) => inicia(p, 'chocolate') && !tem(p, 'quente', 'po'),
  'confeito-pacote': (p) => inicia(p, 'bala', 'balas', 'confeito', 'confeitos', 'drops', 'jujuba', 'chiclete', 'pastilha'),
  'coxinha-congelada': (p) => inicia(p, 'coxinha') && !tem(p, 'asa'),
  'desinfetante-frasco': (p) => inicia(p, 'desinfetante'),
  'desodorante-aerossol': (p) => inicia(p, 'desodorante'),
  'desodorante-roll-on': (p) => inicia(p, 'desodorante'),
  'empanado-congelado': (p) => inicia(p, 'empanado'),
  'espumante-garrafa': (p) => inicia(p, 'espumante', 'champagne', 'prosecco'),
  'farinha-trigo-pacote': (p) => inicia(p, 'farinha') && p.slice(0, 3).includes('trigo'),
  'file-frango-pacote': (p) => (p[0] ?? '').startsWith('file') && tem(p, 'frango') && !tem(p, 'empanado', 'peito'),
  'fralda-infantil-pacote': (p) => inicia(p, 'fralda', 'fraldas') && !tem(p, 'adulto', 'plenitud', 'geriatrica'),
  'hamburguer-congelado': (p) => inicia(p, 'hamburguer'),
  'iogurte-pote': (p) => inicia(p, 'iogurte'),
  'ketchup-squeeze': (p) => inicia(p, 'ketchup'),
  'kit-shampoo-condicionador': (p) => inicia(p, 'kit') && tem(p, 'shampoo'),
  laranja: (p) => inicia(p, 'laranja'),
  'lasanha-congelada': (p) => inicia(p, 'lasanha'),
  'lava-roupas-liquido-frasco': (p) => p[0] === 'lava' && p[1] === 'roupas' && tem(p, 'liquido') && !tem(p, 'po'),
  'leite-po-pacote': (p) => inicia(p, 'leite') && tem(p, 'po') && !tem(p, 'condensado', 'coco'),
  limao: (p) => inicia(p, 'limao'),
  'linguica-calabresa': (p) => inicia(p, 'linguica') && tem(p, 'calabresa'),
  'linguica-toscana': (p) => inicia(p, 'linguica') && tem(p, 'toscana'),
  'maionese-pote': (p) => inicia(p, 'maionese') && !tem(p, 'legumes'),
  'manteiga-pote': (p) => inicia(p, 'manteiga'),
  'margarina-pote': (p) => inicia(p, 'margarina'),
  'milho-verde-lata': (p) => inicia(p, 'milho') && !tem(p, 'ervilha'),
  'molho-tomate-pouch': (p) => inicia(p, 'molho') && tem(p, 'tomate'),
  'multiuso-spray': (p) => inicia(p, 'limpador', 'limpa', 'veja') && tem(p, 'multiuso', 'vidros', 'perfumado', 'veja'),
  'oleo-soja-pet': (p) => inicia(p, 'oleo') && !tem(p, 'capilar', 'corporal', 'essencial'),
  'ovo-cartela': (p) => inicia(p, 'ovo', 'ovos') && !tem(p, 'codorna', 'conserva', 'pascoa'),
  'panettone-caixa': (p) => inicia(p, 'panettone', 'panetone'),
  'pao-forma-pacote': (p) => inicia(p, 'pao') && p.slice(0, 3).includes('forma'),
  'peito-frango-pacote': (p) => inicia(p, 'peito') && tem(p, 'frango') && !tem(p, 'embutido'),
  'pizza-congelada': (p) => inicia(p, 'pizza'),
  'presunto-fatiado': (p) => inicia(p, 'presunto'),
  'queijo-mussarela-peca': (p) => inicia(p, 'queijo') && tem(p, 'mussarela', 'muçarela', 'mucarela') && !tem(p, 'fatiado'),
  'refrigerante-lata-350ml': (p) => inicia(p, 'refrigerante', 'refri'),
  'requeijao-pote': (p) => inicia(p, 'requeijao'),
  'sabonete-barra': (p) => inicia(p, 'sabonete') && !tem(p, 'liquido', 'intimo'),
  'salsicha-hot-dog': (p) => inicia(p, 'salsicha'),
  'suco-pet': (p) => inicia(p, 'suco', 'nectar'),
  'tilapia-postas': (p) => tem(p, 'tilapia') && tem(p, 'posta', 'postas'),
  tomate: (p) => inicia(p, 'tomate') && !tem(p, 'pelado', 'molho', 'extrato', 'polpa', 'pure', 'seco'),
  'vinho-tinto-garrafa': (p) => inicia(p, 'vinho') && !tem(p, 'branco', 'rose'),
  'vinho-branco-garrafa': (p) => inicia(p, 'vinho') && tem(p, 'branco'),
  'vodka-garrafa': (p) => inicia(p, 'vodka'),
  'whey-pote': (p) => inicia(p, 'whey', 'suplemento'),
  'whisky-garrafa': (p) => inicia(p, 'whisky', 'whiskey'),
  'sake-garrafa': (p) => inicia(p, 'saque', 'sake'),
  'costela-pacote': (p) => inicia(p, 'costela'),
  'carne-moida-pacote': (p) => inicia(p, 'carne') && tem(p, 'moida'),
  'leite-uht-1l': (p) => inicia(p, 'leite') && !tem(p, 'po', 'condensado', 'coco', 'fermentado', 'creme'),
};

/** Ilustração de categoria (cat-*): só quando a categoria da oferta bate e o nome não indica outro tipo de produto. */
const CONTRADIZ_CATEGORIA = {
  'cat-acougue': ['caldo', 'tempero', 'molho', 'sazon', 'farofa', 'biscoito', 'pizza', 'lasanha', 'empanado'],
  'cat-bebida': ['achocolatado', 'chocolate', 'biscoito', 'sorvete', 'bala'],
  'cat-mercearia': ['sabonete', 'shampoo', 'detergente'],
};

const CATEGORIA_PARA_CAT = {
  bebidas: 'cat-bebida',
  acougue: 'cat-acougue',
  congelados: 'cat-congelado',
  hortifruti: 'cat-hortifruti',
};

function categoriaSegura(nome, categoria) {
  const slug = CATEGORIA_PARA_CAT[categoria];
  if (!slug) return 'produto-generico';
  const palavras = palavrasDoNome(nome);
  return (CONTRADIZ_CATEGORIA[slug] ?? []).some((x) => palavras.includes(x)) ? 'produto-generico' : slug;
}

/**
 * Devolve o slug se a ilustração é segura para o produto. Se não for, cai na ilustração da categoria
 * (garrafa, bandeja de carne, caixa de congelado, hortifrúti) quando a categoria é clara; senão 'produto-generico'.
 */
export function slugConfiavel(slug, nome, categoria) {
  if (slug === 'produto-generico') return categoriaSegura(nome, categoria);
  const palavras = palavrasDoNome(nome);
  if (slug.startsWith('cat-')) {
    const cat = DEFINICOES_TIPOS[slug]?.categoria;
    if (cat && categoria && cat !== categoria) return categoriaSegura(nome, categoria);
    if ((CONTRADIZ_CATEGORIA[slug] ?? []).some((x) => palavras.includes(x))) return 'produto-generico';
    return slug;
  }
  const regra = REGRAS[slug];
  return regra && regra(palavras) ? slug : categoriaSegura(nome, categoria);
}
