/**
 * Mede a cobertura de imagem e de tamanho das ofertas de public/dados (por loja de origem).
 *   npx tsx scripts/medir-cobertura.mjs [--json]
 * Foto real = imagem da loja ou Open Food Facts. Ilustração = IA com selo "Imagem ilustrativa". Ícone = arte genérica.
 */
import { readFileSync } from 'node:fs';
import { resolverImagemOferta } from '../src/data/imagemOferta.ts';
import { extrairTamanhoProduto } from '../src/data/tamanhoProduto.ts';
import { identidadeProduto, mesmoProduto } from '../src/data/mesmoProduto.ts';

const ler = (f, alt) => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return alt;
  }
};
const ofertas = ler('public/dados/ofertas.json', []);
const imagens = ler('public/dados/imagens.json', {}).imagens ?? {};
const tipos = ler('public/dados/tipos-ilustracao.json', { porChave: {}, tipos: {} });
const manifest = ler('public/img/ia/manifest.json', { version: 1, slugs: [] });
const ctx = { tiposIlustracao: tipos, manifestIa: manifest };

const porOrigem = {};
const total = { ofertas: 0, fotoLoja: 0, fotoOff: 0, ilustracaoIa: 0, iconeGenerico: 0, comTamanho: 0 };
for (const o of ofertas) {
  const k = o.origem ?? 'outra';
  const g = (porOrigem[k] ??= { ofertas: 0, fotoLoja: 0, fotoOff: 0, ilustracaoIa: 0, iconeGenerico: 0, comTamanho: 0 });
  const r = resolverImagemOferta(o, imagens, ctx);
  const tam = extrairTamanhoProduto(o.nome, o.unidade);
  for (const t of [g, total]) {
    t.ofertas++;
    if (r.modo === 'loja') t.fotoLoja++;
    else if (r.modo === 'openfoodfacts') t.fotoOff++;
    else if (r.modo === 'ilustracao' && r.src) t.ilustracaoIa++;
    else t.iconeGenerico++;
    if (tam) t.comTamanho++;
  }
}

// "Também tem aqui": quantas ofertas têm um par em outra loja pelo critério novo (mesmo produto e tamanho).
const ids = ofertas.map((o) => ({ o, id: identidadeProduto(o) }));
let comPar = 0;
for (const a of ids) {
  if (ids.some((b) => b !== a && !b.o.mercadoIds.every((m) => a.o.mercadoIds.includes(m)) && mesmoProduto(a.id, b.id))) comPar++;
}
const saida = { total, porOrigem, ofertasComParEmOutraLoja: comPar, chavesEmImagensJson: Object.keys(imagens).length };
console.log(JSON.stringify(saida, null, process.argv.includes('--json') ? 0 : 2));
