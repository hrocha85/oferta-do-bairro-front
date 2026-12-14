/**
 * Fotos reais vindas das próprias lojas (permitidas): catálogo público do Atacadão (VTEX) e página do produto na
 * loja online do Varandas. Só aceita quando marca, nome e tamanho batem: na dúvida, fica sem foto (ilustrativa).
 */
import { identidadeProduto } from '../../src/data/mesmoProduto.ts';
import { extrairTamanhoProduto } from '../../src/data/tamanhoProduto.ts';
import { normChave } from './chave-produto.mjs';

export const UA = 'OfertaDoBairro/0.1 (ofertadobairro@upbase.com.br)';
const TIMEOUT_MS = 8000;

const AMBIGUAS = new Set([
  'sabores', 'sabor', 'varios', 'variados', 'variadas', 'variadas', 'tipos', 'tipo', 'fragrancias', 'fragrancia',
  'opcoes', 'diversos', 'diversas', 'cores', 'modelos', 'estampas', 'ou',
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET com timeout curto e uma nova tentativa; nunca fica pendurado. */
export async function pegar(url, { json = false, tentativas = 3 } = {}) {
  let ultimo;
  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: json ? 'application/json' : 'text/html,*/*' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: 'follow',
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return json ? await res.json() : await res.text();
    } catch (e) {
      ultimo = e;
      // 429 = limite de requisições: espera mais antes de tentar de novo.
      await sleep(String(e?.message).includes('429') ? 4000 * (i + 1) : 400 * (i + 1));
    }
  }
  throw ultimo;
}

function palavrasDe(id) {
  return id.palavras ? id.palavras.split(' ') : [];
}

/**
 * A foto do catálogo serve para a oferta? Mesma marca, mesmas palavras do nome (aceita no máximo 1 a mais no catálogo)
 * e o MESMO tamanho. Devolve a "distância" (palavras a mais) ou null.
 */
export function avaliarCandidatoLoja(oferta, cand) {
  const a = identidadeProduto(oferta);
  const b = identidadeProduto(cand);
  const pa = palavrasDe(a);
  const pb = palavrasDe(b);
  if (!pa.length || pa.some((p) => AMBIGUAS.has(p))) return null;
  if (!a.tamanho || a.tamanho === 'por-kg' || a.tamanho !== b.tamanho) return null;
  if (a.marca && b.marca && !(a.marca === b.marca || a.marca.includes(b.marca) || b.marca.includes(a.marca))) return null;
  const setB = new Set([...pb, ...b.marca.split('-').filter(Boolean)]);
  if (a.marca && !a.marca.split('-').filter(Boolean).every((t) => setB.has(t) || pb.some((p) => p.includes(t)))) return null;
  const faltando = pa.filter((p) => !pb.includes(p));
  if (faltando.length) return null;
  const extras = pb.filter((p) => !pa.includes(p));
  if (extras.length > 1 || (extras.length === 1 && pa.length < 3)) return null;
  return extras.length;
}

function escolher(oferta, candidatos) {
  const bons = [];
  for (const c of candidatos) {
    const d = avaliarCandidatoLoja(oferta, c);
    if (d != null) bons.push({ c, d });
  }
  if (!bons.length) return null;
  bons.sort((x, y) => x.d - y.d);
  // Mais de um produto diferente empatado no mesmo nível: ambíguo, não escolhe.
  const empatados = bons.filter((x) => x.d === bons[0].d && x.c.id !== bons[0].c.id);
  const mesmaImagem = empatados.every((x) => x.c.imageUrl === bons[0].c.imageUrl);
  if (empatados.length && !mesmaImagem) return null;
  return bons[0].c;
}

/** Atacadão: catálogo público (robots.txt só bloqueia /busca/* e /checkout; a API /io/api é a que o próprio site usa). */
export async function buscarAtacadao(oferta) {
  const id = identidadeProduto(oferta);
  const termos = [oferta.marca ?? '', ...palavrasDe(id)].join(' ').trim();
  const tentativas = [termos, termos.split(' ').slice(0, 4).join(' ')];
  const vistos = new Set();
  for (const q of tentativas) {
    if (!q || vistos.has(q)) continue;
    vistos.add(q);
    const url = `https://www.atacadao.com.br/io/api/catalog_system/pub/products/search?ft=${encodeURIComponent(q)}&_from=0&_to=11`;
    const lista = await pegar(url, { json: true });
    if (!Array.isArray(lista) || !lista.length) continue;
    const candidatos = lista
      .map((p) => {
        const item = p.items?.[0];
        const img = item?.images?.[0]?.imageUrl;
        if (!img) return null;
        return {
          id: String(p.productId),
          nome: p.productName,
          marca: p.brand ?? '',
          imageUrl: img.replace(/\/ids\/(\d+)\//, '/ids/$1-400-400/'),
          produtoUrl: p.link?.replace('secure.atacadao.com.br', 'www.atacadao.com.br') ?? 'https://www.atacadao.com.br',
          ean: item?.ean ?? null,
        };
      })
      .filter(Boolean);
    const achou = escolher(oferta, candidatos);
    if (achou) {
      return {
        imageUrl: achou.imageUrl,
        produtoUrl: achou.produtoUrl,
        license: 'loja',
        fonteLoja: 'Atacadão',
        offNome: achou.nome,
        marca: achou.marca,
        ean: achou.ean,
      };
    }
  }
  return null;
}

function decodificar(s) {
  return s.replace(/\\u0026/g, '&').replace(/\\\//g, '/');
}

/** Varandas (loja online): a própria página do produto da oferta traz a foto (og:image / prod_imagem). */
export async function buscarVarandas(oferta) {
  const url = oferta.fonteUrl ?? '';
  if (!/supermercadovarandasonline\.com\.br\/produto\/\d+/.test(url)) return null;
  const html = await pegar(url);
  if (!html) return null;
  const og = html.match(/property="og:image" content="(https?:[^"]+)"/)?.[1];
  const pi = html.match(/prod_imagem\\?":\\?"(https?:[^"\\]+)/)?.[1];
  const img = decodificar(og ?? pi ?? '');
  if (!img || /produto_default|\/img\/logo\//i.test(img)) return null;
  const titulo = html.match(/property="og:image:alt" content="([^"]+)"/)?.[1] ?? '';
  return {
    imageUrl: img,
    produtoUrl: url,
    license: 'loja',
    fonteLoja: 'Varandas',
    offNome: titulo || oferta.nome,
    marca: oferta.marca ?? '',
  };
}

export { extrairTamanhoProduto, normChave };
