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
import {
  buscarProdutosOff,
  detalheProdutoPorCodigo,
  DELAY_MS,
  tagsMarcaOff,
  tokensTipoProduto,
} from './lib/off-busca.mjs';
import { avaliarMatchOff, extrairQuantidade, tipoProdutoCompativel } from './lib/validar-off-match.mjs';
import { marcaOffEstrita } from './lib/marca-off.mjs';
import { extrairTamanhoProduto } from '../src/data/tamanhoProduto.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OFERTAS_PATH = path.join(ROOT, 'public/dados/ofertas.json');
const IMAGENS_PATH = path.join(ROOT, 'public/dados/imagens.json');
const CACHE_PATH = path.join(__dirname, 'cache/off-imagens.json');

/** Incrementar quando as regras de validação mudarem (força revalidação de matches em cache). */
const RULES_VERSION = 5;
/** Incrementar quando a estratégia de busca mudar (reconsulta nomatch antigos). */
const QUERY_VERSION = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FORCE = process.argv.includes('--force');
/** Limite de tempo total: ao estourar, grava o que já tem e termina (a rotina nunca fica presa no OFF). */
const iArgMin = process.argv.indexOf('--max-minutos');
const MAX_MS = (iArgMin >= 0 ? Number(process.argv[iArgMin + 1]) : 10) * 60_000;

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

function formatBrands(brands) {
  if (Array.isArray(brands)) return brands.map((b) => String(b).replace(/^xx:/, '')).join(', ');
  return brands ?? '';
}

function normMarcas(brands) {
  return normChave(brands || '').split('-').filter(Boolean);
}

function marcaCompativel(marcaOferta, brands) {
  const tokensMarca = tokensProduto('', marcaOferta);
  const extras = tagsMarcaOff(marcaOferta).flatMap((t) => t.split('-'));
  const alvo = [...new Set([...tokensMarca, ...extras])].filter(Boolean);
  if (!alvo.length) return false;
  const partes = normMarcas(brands);
  return alvo.some((t) => partes.some((p) => p.includes(t) || t.includes(p)));
}

function palavrasProdutoMatch(tokensChave, productName, brands = '') {
  if (!tokensChave.length) return false;
  const texto = normChave(`${productName} ${brands}`);
  const nomePartes = texto.split('-').filter((p) => p.length > 1);
  let hits = 0;
  for (const t of tokensChave) {
    if (nomePartes.some((p) => p.includes(t) || t.includes(p))) hits += 1;
  }
  const min = tokensChave.length >= 4 ? 2 : Math.min(2, Math.max(1, tokensChave.length));
  if (hits >= min) return true;
  // OFF com nome curto (só marca + quantidade): um token forte basta se marca bate
  if (nomePartes.length <= 3 && hits >= 1) return true;
  return false;
}

function candidatoPreliminar(oferta, product) {
  if (!marcaCompativel(oferta.marca, product.brands)) return false;
  if (!marcaOffEstrita(oferta.marca, { brands: product.brands, product_name: product.product_name })) return false;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;
  const nomeOff = `${product.product_name ?? ''} ${product.brands ?? ''} ${product.quantity ?? ''}`;
  if (!tipoProdutoCompativel(ofertaTexto, nomeOff)) return false;
  const tipo = tokensTipoProduto(oferta.nome, oferta.marca).slice(0, 6);
  const marcas = tokensProduto('', oferta.marca).slice(0, 2);
  const chave = [...new Set([...(tipo.length ? tipo : tokensProduto(oferta.nome, null).slice(0, 6)), ...marcas])].slice(0, 8);
  if (!palavrasProdutoMatch(chave, nomeOff, product.brands ?? '')) return false;
  return true;
}

function pontuarMatch(oferta, resultado) {
  const peso = resultado.motivo === 'exato' ? 1000 : 500;
  const ofertaTexto = `${oferta.nome} ${oferta.unidade ?? ''}`;
  const offTexto = `${resultado.match.offNome} ${resultado.match.offQuantity}`;
  const qO = extrairQuantidade(ofertaTexto);
  const qF = extrairQuantidade(offTexto);
  let prox = 0;
  if (qO && qF && qO.unidade === qF.unidade) {
    prox = Math.max(0, 100 - Math.abs(qO.valor - qF.valor) / Math.max(qO.valor, 1));
  }
  const tipo = tokensTipoProduto(oferta.nome, oferta.marca);
  const offNorm = normChave(offTexto);
  const tipoHits = tipo.filter((t) => offNorm.includes(t)).length;
  return peso + prox + tipoHits * 10;
}

async function avaliarMatchCompleto(oferta, product) {
  if (!candidatoPreliminar(oferta, product)) return null;
  let detalhe = null;
  const jaTemFoto = Boolean(imageUrl400(product));
  if (product.code && !jaTemFoto) {
    try {
      detalhe = await detalheProdutoPorCodigo(product.code);
    } catch {
      detalhe = null;
    }
  }
  const base = detalhe ?? product;
  const offPayload = {
    product_name: base.product_name ?? product.product_name,
    quantity: base.quantity ?? product.quantity ?? '',
  };
  const avaliacao = avaliarMatchOff(oferta, {
    ...offPayload,
    brands: formatBrands(base.brands) || product.brands,
  });
  if (!avaliacao.motivo || avaliacao.revisar) return null;

  const imageUrl = imageUrl400(base) ??
    (product.code
      ? `https://images.openfoodfacts.org/images/products/${codeToImagePath(product.code)}/front_pt.400.jpg`
      : null);
  if (!imageUrl) return null;

  return {
    match: {
      imageUrl,
      produtoUrl: produtoUrl({ ...base, code: product.code }),
      license: 'CC BY-SA',
      offNome: base.product_name ?? product.product_name,
      offQuantity: base.quantity ?? product.quantity ?? '',
      marca: formatBrands(base.brands) || product.brands,
    },
    motivo: avaliacao.motivo,
    revisar: avaliacao.revisar,
  };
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
  if (cached.revisar) return false;
  const a = avaliarMatchOff(oferta, {
    product_name: cached.match.offNome ?? '',
    quantity: cached.match.offQuantity ?? '',
    brands: cached.match.marca ?? '',
  });
  return Boolean(a.motivo && !a.revisar);
}

function precisaConsultar(cached) {
  if (FORCE) return true;
  if (!cached) return true;
  if (cached.status === 'error') return true;
  if (cached.status === 'nomatch' && ((cached.queryVersion ?? 0) < QUERY_VERSION || cached.revalidacaoRemovido)) return true;
  if (cached.status === 'match' && cached.rulesVersion !== RULES_VERSION) return true;
  if (cached.status === 'revisar') return true;
  return false;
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

  const inicioExec = Date.now();
  let interrompidoPorTempo = false;
  let consultas = 0;
  let matches = 0;
  let semMarca = 0;
  let revalidadosRemovidos = 0;
  const novosMatches = [];

  const beforeMatches = Object.values(cache.entries).filter((e) => e.status === 'match').length;

  // Produtos que já têm foto da própria loja (ou por EAN) com o mesmo tamanho não precisam de consulta ao OFF.
  const atualImgs = (await loadJson(IMAGENS_PATH, { imagens: {} })).imagens ?? {};
  let jaComFotoDaLoja = 0;
  for (const item of unicos) {
    const tam = extrairTamanhoProduto(item.nome, item.unidade)?.chave;
    if (tam && atualImgs[`${item.chave}@${tam}`]) {
      jaComFotoDaLoja += 1;
      continue;
    }
    if (Date.now() - inicioExec > MAX_MS) {
      interrompidoPorTempo = true;
      break;
    }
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
    if (!precisaConsultar(cached)) continue;
    if (cached?.status === 'skip_sem_marca') continue;

    try {
      consultas += 1;
      const { produtos, estrategias } = await buscarProdutosOff(oferta);
      let resultado = null;
      let melhorPonto = -1;
      for (const p of produtos.slice(0, 60)) {
        const cand = await avaliarMatchCompleto(oferta, p);
        if (cand) {
          const ponto = pontuarMatch(oferta, cand);
          if (ponto > melhorPonto) {
            melhorPonto = ponto;
            resultado = cand;
          }
        }
        await sleep(80);
      }
      if (resultado) {
        const wasMatch = cached?.status === 'match';
        cache.entries[chave] = {
          status: 'match',
          rulesVersion: RULES_VERSION,
          queryVersion: QUERY_VERSION,
          queriedAt: new Date().toISOString(),
          match: resultado.match,
          motivo: resultado.motivo,
          revisar: resultado.revisar ?? false,
          estrategias,
        };
        matches += 1;
        if (!wasMatch) {
          novosMatches.push({
            chave,
            nome,
            marca,
            offNome: resultado.match.offNome,
            offQuantity: resultado.match.offQuantity,
            produtoUrl: resultado.match.produtoUrl,
            motivo: resultado.motivo,
          });
        }
      } else {
        cache.entries[chave] = {
          status: 'nomatch',
          queryVersion: QUERY_VERSION,
          queriedAt: new Date().toISOString(),
          estrategias,
        };
      }
    } catch (err) {
      cache.entries[chave] = {
        status: 'error',
        queriedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : String(err),
      };
      console.warn(`Erro OFF [${chave}]:`, err);
    }
    await sleep(DELAY_MS);
    if (consultas % 20 === 0) {
      await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n');
      console.log(`… ${consultas} consultas novas, ${matches} matches válidos em memória`);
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
    listaMatches.push({
      chave,
      nome: item.nome,
      offNome: entry.match.offNome,
      offQuantity: entry.match.offQuantity,
      produtoUrl: entry.match.produtoUrl,
      motivo: entry.motivo,
      revisar: entry.revisar ?? false,
    });
  }

  listaMatches.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  novosMatches.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  matches = listaMatches.length;

  // Preserva o que outros scripts gravaram: fotos das lojas (license "loja") e entradas com tamanho ("chave@200ml").
  const anterior = await loadJson(IMAGENS_PATH, { imagens: {} });
  for (const [k, v] of Object.entries(anterior.imagens ?? {})) {
    if (v?.license === 'loja' || k.includes('@')) imagens[k] = v;
  }
  const out = {
    version: 1,
    atualizadoEm: new Date().toISOString(),
    fonte: 'Fotos das lojas (Atacadão, Varandas) e Open Food Facts (CC BY-SA)',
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
        matchesAntes: beforeMatches,
        matchesDepois: matches,
        taxaMatchPct: taxa,
        jaComFotoDaLoja,
        consultasApiNovas: consultas,
        interrompidoPorTempo,
        revalidadosRemovidos,
        novosMatches,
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