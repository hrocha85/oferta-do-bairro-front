/** Produtos hortifrúti/açougue avulso sem foto gerada nem OFF — agrupados por item. */
import { readFileSync } from 'node:fs';
import { normChave } from './lib/chave-produto.mjs';

const compactas = JSON.parse(readFileSync('public/dados/ofertas.json', 'utf8'));
let imagens = {};
try {
  imagens = JSON.parse(readFileSync('public/dados/imagens.json', 'utf8')).imagens ?? {};
} catch {
  imagens = {};
}

// Réplica mínima da lógica TS (manter alinhado a imagemGerada.ts + categoriaIlustracao)
const REGRAS = [
  { slug: 'alface-crespa', todas: ['alface', 'crespa'], cat: 'hortifruti' },
  { slug: 'banana-prata', todas: ['banana', 'prata'], cat: 'hortifruti' },
  { slug: 'laranja-pera', todas: ['laranja', 'pera'], cat: 'hortifruti' },
  { slug: 'batata-kg', todas: ['batata'], cat: 'hortifruti' },
  { slug: 'tomate-kg', todas: ['tomate'], cat: 'hortifruti' },
  { slug: 'carne-moida', todas: ['carne', 'moida'], cat: 'acougue' },
  { slug: 'peito-frango', todas: ['peito', 'frango'], cat: 'acougue' },
];

const HORTI_CHAVES = [
  'banana', 'tomate', 'alface', 'batata', 'cebola', 'laranja', 'maca', 'limao', 'mamao', 'cenoura',
  'couve', 'melancia', 'abacaxi', 'uva', 'pera', 'morango', 'verdura', 'legume', 'fruta', 'ovo', 'ovos',
];

function categoriaOferta(nome, marca) {
  const t = normChave(`${marca ?? ''} ${nome}`);
  if (t.match(/carne|frango|peito|moida|acem|picanha|costela|linguica|salsicha/)) return 'acougue';
  if (HORTI_CHAVES.some((k) => t.includes(k))) return 'hortifruti';
  return null;
}

function temImagemGerada(nome, marca) {
  const cat = categoriaOferta(nome, marca);
  if (!cat) return false;
  if (cat === 'acougue' && marca?.trim()) return false;
  const texto = normChave(`${nome} ${marca ?? ''}`);
  for (const r of REGRAS) {
    if (r.cat !== cat) continue;
    if (r.todas.every((x) => texto.includes(x))) return true;
  }
  return false;
}

function itemAgrupado(nome) {
  const t = normChave(nome);
  for (const k of HORTI_CHAVES) {
    if (t.includes(k)) return k;
  }
  if (t.includes('carne')) return 'carne';
  if (t.includes('frango')) return 'frango';
  return t.split('-').slice(0, 2).join(' ') || nome.slice(0, 40);
}

const vistos = new Set();
const grupos = {};

for (const row of compactas) {
  const cat = categoriaOferta(row.nome, row.marca);
  if (!cat) continue;
  const chave = `${row.marca ?? ''}::${normChave(row.nome)}`;
  if (vistos.has(chave)) continue;
  vistos.add(chave);
  const chaveOff = row.marca?.trim() ? `${normChave(row.marca)}::${normChave(row.nome)}` : normChave(row.nome);
  if (imagens[chaveOff]) continue;
  if (temImagemGerada(row.nome, row.marca)) continue;
  const item = itemAgrupado(row.nome);
  grupos[item] = (grupos[item] ?? 0) + 1;
}

const ordenado = Object.entries(grupos).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));

console.log(
  JSON.stringify(
    {
      totalProdutosSemFoto: ordenado.reduce((s, [, n]) => s + n, 0),
      itensDistintos: ordenado.length,
      porItem: Object.fromEntries(ordenado),
    },
    null,
    2,
  ),
);