/** Estatísticas de imagens e agrupamento para relatório local. */
import { readFileSync } from 'node:fs';
import { expandirOfertas } from '../src/data/ofertasCatalogo.ts';
import { agruparOfertasParaLista, contagemCartoesRemovidosPeloAgrupamento } from '../src/data/agruparOfertas.ts';
import { resolverImagemOferta } from '../src/data/imagemOferta.ts';
import { chaveProdutoImagem } from '../src/data/chaveProduto.ts';
import { mapLoja } from '../src/data/dadosPublicos.ts';

const compactas = JSON.parse(readFileSync('public/dados/ofertas.json', 'utf8'));
const lojas = JSON.parse(readFileSync('public/dados/lojas.json', 'utf8'));
let imagens = {};
try {
  imagens = JSON.parse(readFileSync('public/dados/imagens.json', 'utf8')).imagens ?? {};
} catch {
  imagens = {};
}

const mercados = lojas.map((l) => mapLoja(l));
const mercadoPorId = (id) => mercados.find((m) => m.id === id);
const expandidas = expandirOfertas(compactas);
const grupos = agruparOfertasParaLista(expandidas, mercadoPorId, (m) => m.distanciaM);

let loja = 0;
let off = 0;
let ilust = 0;
let gen = 0;
for (const o of expandidas) {
  const r = resolverImagemOferta(o, imagens);
  if (r.modo === 'loja') loja++;
  else if (r.modo === 'openfoodfacts') off++;
  else if (r.modo === 'ilustracao') ilust++;
  else gen++;
}

const chavesUnicas = new Set(compactas.map((r) => chaveProdutoImagem(r.nome, r.marca)));
const offUnicos = Object.keys(imagens).length;

console.log(
  JSON.stringify(
    {
      ofertasCompactas: compactas.length,
      ofertasExpandidas: expandidas.length,
      cartoesListaAposAgrupamento: grupos.length,
      cartoesRemovidos: contagemCartoesRemovidosPeloAgrupamento(expandidas.length, grupos),
      produtosUnicos: chavesUnicas.size,
      chavesOffEmImagensJson: offUnicos,
      taxaOffProdutosPct: ((offUnicos / chavesUnicas.size) * 100).toFixed(1),
      instanciasImagem: { loja, openFoodFacts: off, ilustracao: ilust, generico: gen },
    },
    null,
    2,
  ),
);