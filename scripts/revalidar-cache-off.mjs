/**
 * Revalida matches em cache (sem nova consulta à API) após mudança de regras.
 * Grava public/dados/imagens.json só com matches aprovados (revisar=false).
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem } from './lib/chave-produto.mjs';
import { avaliarMatchOff } from './lib/validar-off-match.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const RULES_VERSION = 5;

const ofertas = JSON.parse(await readFile(path.join(ROOT, 'public/dados/ofertas.json'), 'utf8'));
const cachePath = path.join(__dirname, 'cache/off-imagens.json');
const imagensPath = path.join(ROOT, 'public/dados/imagens.json');
const cache = JSON.parse(await readFile(cachePath, 'utf8'));
const byChave = new Map();
for (const row of ofertas) {
  const chave = chaveProdutoImagem(row.nome, row.marca);
  if (!byChave.has(chave)) byChave.set(chave, row);
}

let removidos = 0;
let revisar = 0;
let ok = 0;

for (const [chave, entry] of Object.entries(cache.entries)) {
  if (entry.status !== 'match' || !entry.match) continue;
  const row = byChave.get(chave);
  if (!row) continue;
  const oferta = { nome: row.nome, marca: row.marca, unidade: row.unidade };
  const off = {
    product_name: entry.match.offNome ?? '',
    quantity: entry.match.offQuantity ?? '',
    brands: entry.match.marca ?? '',
  };
  const a = avaliarMatchOff(oferta, off);
  if (!a.motivo) {
    cache.entries[chave] = {
      status: 'nomatch',
      queryVersion: entry.queryVersion ?? 3,
      queriedAt: new Date().toISOString(),
      revalidacaoRemovido: true,
    };
    removidos += 1;
    continue;
  }
  if (a.revisar) {
    cache.entries[chave] = {
      status: 'revisar',
      rulesVersion: RULES_VERSION,
      queriedAt: new Date().toISOString(),
      match: entry.match,
      motivo: a.motivo,
      revisar: true,
    };
    revisar += 1;
    continue;
  }
  entry.rulesVersion = RULES_VERSION;
  entry.motivo = a.motivo;
  entry.revisar = false;
  ok += 1;
}

const imagens = {};
for (const [chave, entry] of Object.entries(cache.entries)) {
  if (entry.status !== 'match' || !entry.match || entry.revisar) continue;
  imagens[chave] = entry.match;
}

await writeFile(cachePath, JSON.stringify(cache, null, 2) + '\n');
await writeFile(
  imagensPath,
  JSON.stringify({
    version: 1,
    atualizadoEm: new Date().toISOString(),
    fonte: 'Open Food Facts (CC BY-SA)',
    regrasVersao: RULES_VERSION,
    imagens,
  }) + '\n',
);

const unicos = new Set(ofertas.map((r) => chaveProdutoImagem(r.nome, r.marca)));
console.log(
  JSON.stringify(
    {
      ok,
      removidos,
      revisar,
      imagensPublicadas: Object.keys(imagens).length,
      taxaPct: ((Object.keys(imagens).length / unicos.size) * 100).toFixed(1),
      rulesVersion: RULES_VERSION,
    },
    null,
    2,
  ),
);