/**
 * Gera public/dados/tipos-ilustracao.json: mapa de produto → slug de ilustração IA genérica.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem, normChave, tokensProduto } from './lib/chave-produto.mjs';
import {
  DEFINICOES_TIPOS,
  classificarTipoIlustracao,
} from './lib/tipos-ilustracao-catalogo.mjs';
import { slugConfiavel } from './lib/tipo-confiavel.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

function temFotoReal(chave, ofertas, imagensOff) {
  if (imagensOff[chave]?.imageUrl) return true;
  // Foto da loja gravada com o tamanho ("marca::nome@200ml").
  const comTamanho = chave + '@';
  if (Object.keys(imagensOff).some((k) => k.startsWith(comTamanho))) return true;
  for (const o of ofertas) {
    const c = chaveProdutoImagem(o.nome, o.marca);
    if (c !== chave) continue;
    if (o.imagemLojaUrl) return true;
    if (o.fotoUrl && o.foto !== 'comunidade') return true;
  }
  return false;
}

function textoSemMarca(nome, marca) {
  const marcaTokens = new Set(tokensProduto('', marca ?? ''));
  const partes = normChave(nome).split('-').filter((p) => p.length > 1 && !marcaTokens.has(p));
  return partes.join('-');
}

async function main() {
  const ofertas = JSON.parse(await readFile(path.join(ROOT, 'public/dados/ofertas.json'), 'utf8'));
  let imagensOff = {};
  try {
    imagensOff = JSON.parse(await readFile(path.join(ROOT, 'public/dados/imagens.json'), 'utf8')).imagens ?? {};
  } catch {
    imagensOff = {};
  }

  const porChave = {};
  const contagens = new Map();

  const vistos = new Map();
  for (const row of ofertas) {
    const chave = chaveProdutoImagem(row.nome, row.marca);
    if (!vistos.has(chave)) {
      vistos.set(chave, { nome: row.nome, marca: row.marca ?? '', categoria: row.categoria, unidade: row.unidade ?? '' });
    }
  }

  for (const [chave, info] of vistos) {
    if (temFotoReal(chave, ofertas, imagensOff)) continue;
    const texto = textoSemMarca(info.nome, info.marca);
    // O classificador por texto casa trechos soltos ("lata" em "achocolatado"): a trava confere a primeira palavra do nome.
    const slug = slugConfiavel(classificarTipoIlustracao(texto), info.nome, info.categoria);
    if (!DEFINICOES_TIPOS[slug]) {
      console.warn('Slug sem definição:', slug, info.nome);
      continue;
    }
    porChave[chave] = slug;
    contagens.set(slug, (contagens.get(slug) ?? 0) + 1);
  }

  const tipos = {};
  for (const [slug, meta] of Object.entries(DEFINICOES_TIPOS)) {
    const q = contagens.get(slug) ?? 0;
    if (q === 0) continue;
    tipos[slug] = { ...meta, quantidadeProdutos: q };
  }

  const slugsOrdenados = Object.keys(tipos).sort(
    (a, b) => tipos[b].quantidadeProdutos - tipos[a].quantidadeProdutos || a.localeCompare(b, 'pt-BR'),
  );
  const tiposOrdenados = {};
  for (const slug of slugsOrdenados) tiposOrdenados[slug] = tipos[slug];

  const out = {
    version: 1,
    atualizadoEm: new Date().toISOString(),
    porChave,
    tipos: tiposOrdenados,
  };

  const outPath = path.join(ROOT, 'public/dados/tipos-ilustracao.json');
  await writeFile(outPath, JSON.stringify(out, null, 2) + '\n');

  console.log(
    JSON.stringify(
      {
        arquivo: outPath,
        produtosUnicos: vistos.size,
        semFotoReal: Object.keys(porChave).length,
        tiposUsados: Object.keys(tiposOrdenados).length,
        top5: slugsOrdenados.slice(0, 5).map((s) => ({ slug: s, q: tiposOrdenados[s].quantidadeProdutos })),
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});