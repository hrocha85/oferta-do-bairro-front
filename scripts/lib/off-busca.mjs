/**
 * Busca multiestratégia no Open Food Facts (world + br, v2 + search API).
 */
import { normChave, tokensProduto } from './chave-produto.mjs';
import { extrairQuantidade } from './validar-off-match.mjs';

export const UA = 'OfertaDoBairro/0.1 (ofertadobairro@upbase.com.br)';
export const DELAY_MS = 550;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Marca da oferta → tags OFF alternativas (normalizadas, sem acento). */
export const MARCA_TAGS_OFF = {
  nestle: ['nestle', 'nescau', 'nespresso', 'garoto', 'mucilon'],
  'nescau-nestle': ['nescau', 'nestle'],
  nescau: ['nescau', 'nestle'],
  piracanjuba: ['piracanjuba'],
  sadia: ['sadia'],
  seara: ['seara'],
  perdigao: ['perdigao', 'perdigão'],
  qualy: ['qualy', 'danone'],
  ype: ['ype', 'ypê'],
  omo: ['omo', 'unilever'],
  'coca-cola': ['coca-cola', 'cocacola'],
  pilao: ['pilao', 'pilão'],
  camil: ['camil'],
  'tio-joao': ['tio-joao', 'tio joao'],
  uniao: ['uniao', 'união'],
  italac: ['italac'],
  fort: ['fort', 'danone'],
  assai: ['assai', 'nescau'],
};

const ABREV_TIPO = [
  ['achocolatado', ['achoc', 'chocolatado']],
  ['leite', ['leite', 'lactea', 'láctea']],
  ['refrigerante', ['refri', 'refrigerante']],
  ['detergente', ['deterg', 'detergente']],
  ['amaciante', ['amac', 'amaciante']],
  ['sabao', ['sabao', 'sabão', 'sab em po', 'sabão']],
  ['cafe', ['cafe', 'café', 'coffee']],
  ['arroz', ['arroz']],
  ['feijao', ['feijao', 'feijão']],
  ['macarrao', ['macarrao', 'macarrão', 'massa']],
];

export function sanitizarBusca(s) {
  return s.replace(/[^\p{L}\p{N}\s.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function normBusca(s) {
  return normChave(s).replace(/-/g, ' ');
}

/** Tokens de tipo de produto para a query (sem marca, sem tamanho). */
export function tokensTipoProduto(nome, marca) {
  const marcaNorm = normChave(marca ?? '');
  const tokens = tokensProduto(nome, null).filter((t) => !marcaNorm.includes(t) && t.length > 2);
  const out = [...tokens];
  const texto = normBusca(`${nome} ${marca ?? ''}`);
  for (const [, sinonimos] of ABREV_TIPO) {
    if (sinonimos.some((s) => texto.includes(normBusca(s)))) {
      const canon = sinonimos[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!out.includes(canon)) out.unshift(canon);
    }
  }
  return out.slice(0, 6);
}

export function tagsMarcaOff(marca) {
  const m = normChave(marca);
  if (MARCA_TAGS_OFF[m]) return MARCA_TAGS_OFF[m];
  const principal = m.split('-')[0];
  if (MARCA_TAGS_OFF[principal]) return MARCA_TAGS_OFF[principal];
  return [principal || m].filter(Boolean);
}

export async function fetchJson(url, retries = 3) {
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

function formatBrands(brands) {
  if (Array.isArray(brands)) return brands.map((b) => String(b).replace(/^xx:/, '')).join(', ');
  return brands ?? '';
}

function hitParaProduto(h) {
  return {
    code: h.code,
    product_name: h.product_name ?? '',
    brands: formatBrands(h.brands),
    quantity: h.quantity ?? '',
    image_front_small_url: h.image_front_small_url,
    image_front_url: h.image_front_url,
  };
}

async function buscarSearchApi(q) {
  const query = sanitizarBusca(q);
  if (!query) return [];
  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('page_size', '20');
  try {
    const data = await fetchJson(url.toString());
    const hits = (data.hits ?? []).filter((h) => {
      const countries = h.countries ?? [];
      return countries.length === 0 || countries.some((c) => String(c).toLowerCase().includes('brazil'));
    });
    return hits.map(hitParaProduto);
  } catch (err) {
    if (err instanceof Error && err.message.includes('422')) return [];
    throw err;
  }
}

async function buscarApiV2(base, params, pages = 2) {
  const todos = [];
  const seen = new Set();
  for (let page = 1; page <= pages; page++) {
    const url = new URL(`${base}/api/v2/search`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    url.searchParams.set('page_size', '25');
    url.searchParams.set('page', String(page));
    url.searchParams.set(
      'fields',
      'code,product_name,brands,quantity,image_front_small_url,image_front_url,countries_tags',
    );
    const data = await fetchJson(url.toString());
    const products = data.products ?? [];
    if (!products.length) break;
    for (const p of products) {
      if (!p.code || seen.has(p.code)) continue;
      const countries = p.countries_tags ?? [];
      if (
        countries.length &&
        !countries.some((c) => String(c).includes('brazil') || String(c).includes('brasil'))
      ) {
        continue;
      }
      seen.add(p.code);
      todos.push(hitParaProduto(p));
    }
    if (page >= (data.page_count ?? 1)) break;
    await sleep(200);
  }
  return todos;
}

function dedupCodigos(listas) {
  const seen = new Set();
  const out = [];
  for (const lista of listas) {
    for (const p of lista) {
      if (!p.code || seen.has(p.code)) continue;
      seen.add(p.code);
      out.push(p);
    }
  }
  return out;
}

/** Extrai EAN-13 do texto da oferta, se houver. */
export function extrairCodigoBarras(nome, unidade) {
  const t = `${nome} ${unidade ?? ''}`.replace(/\D/g, ' ');
  const nums = t.match(/\b(\d{13})\b/);
  return nums?.[1] ?? null;
}

export async function detalheProdutoPorCodigo(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,brands,quantity,image_front_small_url,image_front_url,url`;
  const data = await fetchJson(url);
  return data.product ?? null;
}

/**
 * Monta consultas de busca e executa em sequência (com deduplicação).
 * @param {{ nome: string, marca?: string, unidade?: string }} oferta
 */
export async function buscarProdutosOff(oferta) {
  const { nome, marca = '', unidade = '' } = oferta;
  const tipo = tokensTipoProduto(nome, marca);
  const tags = tagsMarcaOff(marca);
  const estrategias = [];

  const ean = extrairCodigoBarras(nome, unidade);
  if (ean) {
    const det = await detalheProdutoPorCodigo(ean);
    if (det) {
      return {
        produtos: [hitParaProduto(det)],
        estrategias: [`barcode:${ean}`],
      };
    }
  }

  for (const tag of tags.slice(0, 2)) {
    estrategias.push(`v2-br:brands_tags=${tag}`);
    estrategias.push(`v2-world:brands_tags=${tag}`);
  }

  const qMarcaTipo = sanitizarBusca([marca, ...tipo.slice(0, 3)].filter(Boolean).join(' '));
  if (qMarcaTipo) estrategias.push(`search:${qMarcaTipo}`);

  const qtd = extrairQuantidade(`${nome} ${unidade ?? ''}`);
  if (qtd && tags[0]) {
    const lit = qtd.unidade === 'g' ? `${Math.round(qtd.valor)} g` : `${Math.round(qtd.valor)} ml`;
    estrategias.push(
      `v2-br:q=${sanitizarBusca(`${tags[0].replace(/-/g, ' ')} ${lit}`)}`,
    );
  }

  const resultados = [];
  const usados = new Set();

  for (const est of estrategias) {
    if (usados.has(est)) continue;
    usados.add(est);
  }

  const rodar = async (est) => {
    if (est.startsWith('search:')) return buscarSearchApi(est.slice(7));
    if (est.startsWith('v2-br:brands_tags=')) {
      const tag = est.split('=')[1];
      return buscarApiV2('https://br.openfoodfacts.org', { brands_tags: tag });
    }
    if (est.startsWith('v2-world:brands_tags=')) {
      const tag = est.split('=')[1];
      return buscarApiV2('https://world.openfoodfacts.org', { brands_tags: tag });
    }
    if (est.startsWith('v2-br:q=')) {
      return buscarApiV2('https://br.openfoodfacts.org', { search_terms: est.slice(7) }, 1);
    }
    if (est.startsWith('v2-world:q=')) {
      return buscarApiV2('https://world.openfoodfacts.org', { search_terms: est.slice(7) }, 1);
    }
    return [];
  };

  for (const est of estrategias) {
    if (!usados.has(est)) continue;
    const ja = dedupCodigos(resultados).length;
    if (est.startsWith('v2-world:') && ja >= 12) continue;
    if (est.startsWith('search:') && ja >= 8) continue;
    try {
      const batch = await rodar(est);
      if (batch.length) resultados.push(batch);
    } catch {
      // segue para próxima estratégia
    }
    if (dedupCodigos(resultados).length >= 28) break;
    await sleep(200);
  }

  return { produtos: dedupCodigos(resultados), estrategias: [...usados] };
}