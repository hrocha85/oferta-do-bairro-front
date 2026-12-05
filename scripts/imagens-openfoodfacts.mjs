/**
 * Busca fotos de embalagem no Open Food Facts (alta confiança) e grava public/dados/imagens.json.
 * Execução incremental: usa scripts/cache/off-imagens.json (nomatch e match válidos são reaproveitados).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chaveProdutoImagem,
  normChave,
  tokensProduto,
} from './lib/chave-produto.mjs';
import { validarMatchOff } from './lib/validar-off-match.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OFERTAS_PATH = path.join(ROOT, 'public/dados/ofertas.json');
const IMAGENS_PATH = path.join(ROOT, 'public/dados/imagens.json');
const CACHE_PATH = path.join(__dirname, 'cache/off-imagens.json');
const UA = 'OfertaDoBairro/0.1 (ofertadobairro@upbase.com.br)';
const DELAY_MS = 550;
/** Incrementar quando as regras de validação mudarem (força revalidação de matches em cache). */
const RULES_VERSION = 2;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FORCE = process.argv.includes('--force');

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

function candidatoPreliminar(oferta, product) {
  if (!marcaCompativel(oferta.marca, product.brands)) return false;
  const chave = tokensProduto(oferta.nome, null).slice(0, 8);
  if (!palavrasProdutoMatch(chave, product.product_name)) return false;
  return true;
}

async function avaliarMatchCompleto(oferta, product) {
  if (!candidatoPreliminar(oferta, product)) return null;
  const detalhe = await detalheProduto(product.code);
  const base = detalhe ?? product;
  if (
    !validarMatchOff(oferta, {
      product_name: base.product_name ?? product.product_name,
      quantity: base.quantity ?? product.quantity ?? '',
    })
  ) {
    return null;
  }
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
    offQuantity: base.quantity ?? product.quantity ?? '',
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

function cacheMatchValido(oferta, cached) {
  if (cached?.status !== 'match' || !cached.match) return false;
  if (cached.rulesVersion !== RULES_VERSION) return false;
  return validarMatchOff(oferta, {
    product_name: cached.match.offNome ?? '',
    quantity: cached.match.offQuantity ?? '',
  });
}

async function main() {
  const ofertas = JSON.parse(await readFile(OFERTAS_PATH, 'utf8'));
  const unicos = produtosUnicos(ofertas);
  await mkdir(path.dirname(CACHE_PATH), { recursive: true });

  const cache = await loadJson(CACHE_PATH, { version: 1, entries: {} });
  if (!cache.entries) cache.entries = {};

  for (const [k, v] of Object.entries(cache.entries)) {
    if (v?.status === 'error') delete cache.entries[k];
  }

  let consultas = 0;
  let matches = 0;
  let semMarca = 0;
  let revalidadosRemovidos = 0;

  for (const item of unicos) {
    const { chave, nome, marca, unidade } = item;
    const oferta = { nome, marca, unidade };

    if (!marca.trim()) {
      semMarca += 1;
      cache.entries[chave] = { status: 'skip_sem_marca', queriedAt: new Date().toISOString() };
      continue;
    }

    const cached = cache.entries[chave];
    if (cacheMatchValido(oferta, cached)) {
      matches += 1;
      continue;
    }
    if (cached?.status === 'match') {
      delete cache.entries[chave];
      revalidadosRemovidos += 1;
    }
    if (cached?.status === 'nomatch' && !FORCE) continue;
    if (cached?.status === 'skip_sem_marca') continue;

    const marcaNorm = normChave(marca);
    const tokens = tokensProduto(nome, null).filter((t) => t.length > 3 && !marcaNorm.includes(t));
    const searchTerms = sanitizarBusca([marca, ...tokens.slice(0, 2)].filter(Boolean).join(' '));
    try {
      consultas += 1;
      const products = await buscarOff(searchTerms);
      let match = null;
      for (const p of products) {
        match = await avaliarMatchCompleto(oferta, p);
        if (match) break;
        await sleep(200);
      }
      if (match) {
        cache.entries[chave] = {
          status: 'match',
          rulesVersion: RULES_VERSION,
          queriedAt: new Date().toISOString(),
          match,
          searchTerms,
        };
        matches += 1;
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
      console.log(`… ${consultas} consultas novas, ${matches} matches válidos`);
    }
  }

  const ofertaPorChave = new Map(unicos.map((u) => [u.chave, u]));
  const imagens = {};
  const listaMatches = [];
  for (const [chave, entry] of Object.entries(cache.entries)) {
    if (entry.status !== 'match' || !entry.match) continue;
    const item = ofertaPorChave.get(chave);
    if (!item) continue;
    const oferta = { nome: item.nome, marca: item.marca, unidade: item.unidade };
    if (!cacheMatchValido(oferta, entry)) continue;
    imagens[chave] = entry.match;
    listaMatches.push({ chave, nome: item.nome, offNome: entry.match.offNome });
  }

  listaMatches.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  matches = listaMatches.length;

  const out = {
    version: 1,
    atualizadoEm: new Date().toISOString(),
    fonte: 'Open Food Facts (CC BY-SA)',
    regrasVersao: RULES_VERSION,
    imagens,
  };

  await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n');
  await writeFile(IMAGENS_PATH, JSON.stringify(out) + '\n');

  const taxa = unicos.length ? ((matches / unicos.length) * 100).toFixed(1) : '0';
  console.log(
    JSON.stringify(
      {
        produtosUnicos: unicos.length,
        comMarca: unicos.length - semMarca,
        semMarca,
        matches,
        taxaMatchPct: taxa,
        consultasApiNovas: consultas,
        revalidadosRemovidos,
        matchesFinais: listaMatches,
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