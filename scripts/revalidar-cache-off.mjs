/**
 * Revalida matches em cache (sem nova consulta à API) após mudança de regras.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem } from './lib/chave-produto.mjs';
import { validarMatchOff } from './lib/validar-off-match.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const RULES_VERSION = 4;

const ofertas = JSON.parse(await readFile(path.join(ROOT, 'public/dados/ofertas.json'), 'utf8'));
const cachePath = path.join(__dirname, 'cache/off-imagens.json');
const cache = JSON.parse(await readFile(cachePath, 'utf8'));
const byChave = new Map();
for (const row of ofertas) {
  const chave = chaveProdutoImagem(row.nome, row.marca);
  if (!byChave.has(chave)) byChave.set(chave, row);
}

let removidos = 0;
let ok = 0;
for (const [chave, entry] of Object.entries(cache.entries)) {
  if (entry.status !== 'match' || !entry.match) continue;
  const row = byChave.get(chave);
  if (!row) continue;
  const oferta = { nome: row.nome, marca: row.marca, unidade: row.unidade };
  const modo = entry.motivo === 'mesma_linha' ? 'mesma_linha' : 'exato';
  if (
    !validarMatchOff(oferta, {
      product_name: entry.match.offNome ?? '',
      quantity: entry.match.offQuantity ?? '',
    }, { modo })
  ) {
    cache.entries[chave] = {
      status: 'nomatch',
      queryVersion: 3,
      queriedAt: new Date().toISOString(),
      revalidacaoRemovido: true,
    };
    removidos += 1;
  } else {
    entry.rulesVersion = RULES_VERSION;
    ok += 1;
  }
}

await writeFile(cachePath, JSON.stringify(cache, null, 2) + '\n');
console.log(JSON.stringify({ ok, removidos, rulesVersion: RULES_VERSION }, null, 2));