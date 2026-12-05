/** Exporta lista completa de matches (publicados + revisar) com flag revisar. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem } from './lib/chave-produto.mjs';
import { avaliarMatchOff } from './lib/validar-off-match.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const outPath = process.argv[2] ?? path.join(ROOT, 'public/dados/off-matches-relatorio.json');

const ofertas = JSON.parse(await readFile(path.join(ROOT, 'public/dados/ofertas.json'), 'utf8'));
const cache = JSON.parse(await readFile(path.join(__dirname, 'cache/off-imagens.json'), 'utf8'));
const byChave = new Map(ofertas.map((r) => [chaveProdutoImagem(r.nome, r.marca), r]));

const lista = [];
for (const [chave, entry] of Object.entries(cache.entries ?? {})) {
  if (!entry.match) continue;
  if (entry.status !== 'match' && entry.status !== 'revisar') continue;
  const row = byChave.get(chave);
  if (!row) continue;
  const oferta = { nome: row.nome, marca: row.marca, unidade: row.unidade };
  const off = {
    product_name: entry.match.offNome ?? '',
    quantity: entry.match.offQuantity ?? '',
    brands: entry.match.marca ?? '',
  };
  const a = avaliarMatchOff(oferta, off);
  lista.push({
    chave,
    nome: row.nome,
    marca: row.marca,
    offNome: entry.match.offNome,
    offQuantity: entry.match.offQuantity,
    offMarca: entry.match.marca,
    produtoUrl: entry.match.produtoUrl,
    motivo: entry.motivo ?? a.motivo,
    revisar: entry.status === 'revisar' || a.revisar || !a.motivo,
    publicado: entry.status === 'match' && !entry.revisar && a.motivo && !a.revisar,
  });
}

lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
await writeFile(outPath, JSON.stringify({ geradoEm: new Date().toISOString(), total: lista.length, lista }, null, 2) + '\n');
console.log(JSON.stringify({ arquivo: outPath, total: lista.length, publicados: lista.filter((x) => x.publicado).length, revisar: lista.filter((x) => x.revisar).length }, null, 2));