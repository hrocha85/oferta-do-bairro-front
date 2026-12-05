/**
 * Busca fotos de embalagem no Open Food Facts (alta confiança) e grava public/dados/imagens.json.
 * Cache de chamadas: scripts/cache/off-imagens.json
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chaveProdutoImagem,
  extrairTamanho,
  normChave,
  tokensProduto,
} from './lib/chave-produto.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OFERTAS_PATH = path.join(ROOT, 'public/dados/ofertas.json');
const IMAGENS_PATH = path.join(ROOT, 'public/dados/imagens.json');
const CACHE_PATH = path.join(__dirname, 'cache/off-imagens.json');
const UA = 'OfertaDoBairro/0.1 (ofertadobairro@upbase.com.br)';
const DELAY_MS = 550;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function imageUrl400(product) {
  const raw =
    product.image_front_small_url ??
    product.image_front_url ??
    product.image_url ??
    '';
  if (!raw) return null;
  if (raw.includes('openfoodfacts.org')) {
    return raw
      .replace(/\.(\d+)\.(jpg|jpeg|png|webp)/i, '.400.$2')
      .replace(/\/small\//, '/400/');
  }
  return raw;
}

function produtoUrl(product) {
  if (product.url) return product.url;
  if (product.link) return product.link;
  if (product.code) return `https://br.openfoodfacts.org/produto/${product.code}`;
  return 'https://world.openfoodfacts.org';
}

function normMarcas(brands) {
  return normChave(brands || '').split('-').filter(Boolean);
}

function marcaCompativel(marcaOferta, brands) {
  const tokensMarca = tokensProduto('', marcaOferta);
  if (!tokensMarca.length) return false;
  const partes = normMarcas(brands);
  return tokensMarca.every((t) => partes.some((p) => p.includes(t) || t.includes(p)));
}

function palavrasProdutoMatch(tokensChave, productName) {
  if (!tokensChave.length) return false;
  const nomePartes = normChave(productName).split('-').filter((p) => p.length > 1);
  let hits = 0;
  for (const t of tokensChave) {
    if (nomePartes.some((p) => p.includes(t) || t.includes(p))) hits += 1;
  }
  const min = tokensChave.length >= 4 ? 2 : Math.min(2, Math.max(1, tokensChave.length));
  return hits >= min;
}

function tamanhoCompativel(tamanhoOferta, quantity) {
  if (!tamanhoOferta) return true;
  if (!quantity) return true;
  const q = normChave(quantity).replace(/-/g, '');
  const alvo = normChave(tamanhoOferta).replace(/-/g, '');
  return q.includes(alvo) || alvo.includes(q);
}

function candidatoMatch(oferta, product) {
  if (!marcaCompativel(oferta.marca, product.brands)) return false;
  const chave = tokensProduto(oferta.nome, null).slice(0, 8);
  if (!palavrasProdutoMatch(chave, product.product_name)) return false;
  const tam = extrairTamanho(oferta.nome, oferta.unidade);
  if (!tamanhoCompativel(tam, product.quantity)) return false;
  return true;
}

async function avaliarMatchCompleto(oferta, product) {
  if (!candidatoMatch(oferta, product)) return null;
  const detalhe = await detalheProduto(product.code);
  const base = detalhe ?? product;
  const imageUrl = imageUrl400(base) ??
    (product.code
      ? `https://images.openfoodfacts.org/images/products/${codeToImagePath(product.code)}/front_pt.400.jpg`
      : null);
  if (!imageUrl) return null;
  return {
    imageUrl,
    produtoUrl: produtoUrl({ ...base, code: product.code }),
    license: 'CC BY-SA',
    offNome: base.product_name ?? product.product_name,
    marca: formatBrands(base.brands) || product.brands,
  };
}

function formatBrands(brands) {
  if (Array.isArray(brands)) return brands.map((b) => String(b).replace(/^xx:/, '')).join(', ');
  return brands ?? '';
}

function codeToImagePath(code) {
  const c = String(code).replace(/\D/g, '');
  const parts = [];
  for (let i = 0; i < c.length; ) {
    const rest = c.length - i;
    if (rest <= 4) {
      parts.push(c.slice(i));
      break;
    }
    parts.push(c.slice(i, i + 3));
    i += 3;
  }
  return parts.join('/');
}

async function fetchJson(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return res.json();
    if (res.status === 422) throw new Error('OFF HTTP 422');
    if (res.status === 503 || res.status === 429) {
      await sleep(800 * (i + 1));
      continue;
    }
    throw new Error(`OFF HTTP ${res.status}`);
  }
  throw new Error('OFF HTTP timeout/503');
}

function sanitizarBusca(s) {
  return s.replace(/[^\p{L}\p{N}\s.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

async function detalheProduto(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,brands,quantity,image_front_small_url,image_front_url,url`;
  const data = await fetchJson(url);
  return data.product ?? null;
}

async function buscarOff(searchTerms) {
  const q = sanitizarBusca(searchTerms);
  if (!q) return [];
  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('page_size', '20');
  try {
    const data = await fetchJson(url.toString());
    const hits = (data.hits ?? []).filter((h) => {
      const countries = h.countries ?? [];
      return countries.length === 0 || countries.some((c) => String(c).includes('brazil'));
    });
    return hits.map((h) => ({
      code: h.code,
      product_name: h.product_name ?? '',
      brands: formatBrands(h.brands),
      quantity: h.quantity,
    }));
  } catch (err) {
    if (err instanceof Error && err.message.includes('422')) return [];
    throw err;
  }
}

async function loadJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function produtosUnicos(ofertas) {
  const map = new Map();
  for (const row of ofertas) {
    const chave = chaveProdutoImagem(row.nome, row.marca);
    if (!map.has(chave)) {
      map.set(chave, { chave, nome: row.nome, marca: row.marca ?? '', unidade: row.unidade ?? '' });
    }
  }
  return [...map.values()];
}

async function main() {
  const ofertas = JSON.parse(await readFile(OFERTAS_PATH, 'utf8'));
  const unicos = produtosUnicos(ofertas);
  await mkdir(path.dirname(CACHE_PATH), { recursive: true });

  const cache = await loadJson(CACHE_PATH, { version: 1, entries: {} });
  for (const [k, v] of Object.entries(cache.entries ?? {})) {
    if (v?.status === 'error') delete cache.entries[k];
  }
  const imagensExistentes = await loadJson(IMAGENS_PATH, { version: 1, imagens: {} });

  const imagens = { ...(imagensExistentes.imagens ?? {}) };
  const amostras = [];
  let consultas = 0;
  let matches = 0;
  let semMarca = 0;

  for (const item of unicos) {
    const { chave, nome, marca, unidade } = item;
    if (!marca.trim()) {
      semMarca += 1;
      cache.entries[chave] = { status: 'skip_sem_marca', queriedAt: new Date().toISOString() };
      continue;
    }

    const cached = cache.entries[chave];
    if (cached?.status === 'match' && cached.match) {
      imagens[chave] = cached.match;
      matches += 1;
      if (amostras.length < 10) amostras.push({ nome, offNome: cached.match.offNome });
      continue;
    }
    if (cached?.status === 'nomatch') continue;
    if (cached?.status === 'error') {
      /* re-tenta */
    }

    const marcaNorm = normChave(marca);
    const tokens = tokensProduto(nome, null)
      .filter((t) => t.length > 3 && !marcaNorm.includes(t));
    const searchTerms = sanitizarBusca([marca, ...tokens.slice(0, 2)].filter(Boolean).join(' '));
    try {
      consultas += 1;
      const products = await buscarOff(searchTerms);
      let match = null;
      for (const p of products) {
        match = await avaliarMatchCompleto({ nome, marca, unidade }, p);
        if (match) break;
        await sleep(200);
      }
      if (match) {
        cache.entries[chave] = { status: 'match', queriedAt: new Date().toISOString(), match, searchTerms };
        imagens[chave] = match;
        matches += 1;
        if (amostras.length < 10) amostras.push({ nome, offNome: match.offNome });
      } else {
        cache.entries[chave] = { status: 'nomatch', queriedAt: new Date().toISOString(), searchTerms };
      }
    } catch (err) {
      cache.entries[chave] = {
        status: 'error',
        queriedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : String(err),
        searchTerms,
      };
      console.warn(`Erro OFF [${chave}]:`, err);
    }
    await sleep(DELAY_MS);
    if (consultas % 25 === 0) {
      await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n');
      console.log(`… ${consultas} consultas, ${matches} matches até agora`);
    }
  }

  const out = {
    version: 1,
    atualizadoEm: new Date().toISOString(),
    fonte: 'Open Food Facts (CC BY-SA)',
    imagens,
  };

  await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n');
  await writeFile(IMAGENS_PATH, JSON.stringify(out) + '\n');

  const taxa = unicos.length ? ((matches / unicos.length) * 100).toFixed(1) : '0';
  console.log(JSON.stringify({
    produtosUnicos: unicos.length,
    comMarca: unicos.length - semMarca,
    semMarca,
    matches,
    taxaMatchPct: taxa,
    consultasApi: consultas,
    amostras,
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});