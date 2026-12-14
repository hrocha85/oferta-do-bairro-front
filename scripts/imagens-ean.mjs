/**
 * Foto do Open Food Facts por código de barras (EAN), para ofertas que trazem o código (Colosso: campo "barcode").
 *
 *   node scripts/imagens-ean.mjs [--colosso-dir <pasta com col-*.json da coleta>] [--max-minutos 4]
 *
 * O EAN identifica o produto sem ambiguidade; mesmo assim só entra a foto se o tamanho da embalagem no OFF for o
 * mesmo da oferta e a marca do OFF aparecer no nome da oferta. Timeout de 8 s, 1 consulta por vez, cache em
 * scripts/cache/imagens-ean.json e limite de tempo total (se o OFF travar, grava o que tem e sai).
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem, normChave } from './lib/chave-produto.mjs';
import { pegar } from './lib/imagens-lojas.mjs';
import { extrairTamanhoProduto } from '../src/data/tamanhoProduto.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OFERTAS_PATH = path.join(ROOT, 'public/dados/ofertas.json');
const IMAGENS_PATH = path.join(ROOT, 'public/dados/imagens.json');
const CACHE_PATH = path.join(__dirname, 'cache/imagens-ean.json');
const REGRAS = 1;

const arg = (n, p) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : p;
};
const MAX_MS = Number(arg('--max-minutos', '4')) * 60_000;
const COLOSSO_DIR = arg('--colosso-dir', null);
const ler = async (f, alt) => {
  try {
    return JSON.parse(await readFile(f, 'utf8'));
  } catch {
    return alt;
  }
};

function url400(raw) {
  if (!raw) return null;
  return raw.replace(/\.(\d+)\.(jpg|jpeg|png|webp)$/i, '.400.$2');
}

/** EAN por sku do Colosso, lido dos arquivos brutos da coleta (campo barcode). */
async function eansColosso(dir) {
  const mapa = new Map();
  if (!dir) return mapa;
  for (const f of (await readdir(dir)).filter((x) => /^col-\d+\.json$/.test(x))) {
    const j = await ler(path.join(dir, f), {});
    for (const p of j.return?.products ?? []) if (p.barcode && /^\d{8,14}$/.test(String(p.barcode))) mapa.set(String(p.sku), String(p.barcode));
  }
  return mapa;
}

export function avaliarEan(oferta, off) {
  const tam = extrairTamanhoProduto(oferta.nome, oferta.unidade);
  if (!tam || tam.chave === 'por-kg') return 'oferta sem tamanho';
  const tamOff = extrairTamanhoProduto(`${off.product_name ?? ''} ${off.quantity ?? ''}`, off.quantity);
  if (!tamOff) return 'OFF sem tamanho';
  if (tamOff.chave !== tam.chave) return `tamanho diferente (${tamOff.texto})`;
  const marcas = String(off.brands ?? '').split(',').map((b) => normChave(b)).filter(Boolean);
  const nomeNorm = normChave(oferta.nome);
  const ok = marcas.some((m) => m.split('-').every((t) => nomeNorm.split('-').some((p) => p.startsWith(t.slice(0, 4)) || t.startsWith(p.slice(0, 4)))));
  if (!ok) return 'marca do OFF não aparece no nome';
  return null;
}

async function main() {
  const inicio = Date.now();
  const ofertas = await ler(OFERTAS_PATH, []);
  const porSku = await eansColosso(COLOSSO_DIR);
  const itens = new Map();
  for (const o of ofertas) {
    let ean = o.ean ? String(o.ean) : null;
    if (!ean && o.origem === 'onlinesim') {
      const sku = o.fonteUrl?.match(/sku (\d+)/)?.[1];
      ean = sku ? (porSku.get(sku) ?? null) : null;
    }
    if (!ean) continue;
    const tam = extrairTamanhoProduto(o.nome, o.unidade);
    if (!tam) continue;
    const k = `${chaveProdutoImagem(o.nome, o.marca)}@${tam.chave}`;
    if (!itens.has(k)) itens.set(k, { o, ean });
  }
  const cache = await ler(CACHE_PATH, { version: 1, entries: {} });
  const pend = [...itens].filter(([k, v]) => {
    const c = cache.entries[k];
    return !c || c.regras !== REGRAS || c.ean !== v.ean || (c.status !== 'achou' && Date.now() - Date.parse(c.em) > 7 * 86_400_000);
  });
  console.log(`ofertas com EAN: ${itens.size}; a consultar: ${pend.length}`);
  let i = 0;
  let erros = 0;
  let interrompido = false;
  const motivos = {};
  async function trab() {
    while (i < pend.length) {
      if (Date.now() - inicio > MAX_MS) {
        interrompido = true;
        return;
      }
      const [k, { o, ean }] = pend[i++];
      try {
        const j = await pegar(
          `https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=code,product_name,brands,quantity,image_front_url,image_url`,
          { json: true },
        );
        const p = j?.status === 1 ? j.product : null;
        const img = url400(p?.image_front_url ?? p?.image_url);
        let motivo = !p ? 'não está no OFF' : !img ? 'sem foto no OFF' : avaliarEan(o, p);
        cache.entries[k] =
          motivo === null
            ? {
                status: 'achou',
                regras: REGRAS,
                ean,
                em: new Date().toISOString(),
                match: {
                  imageUrl: img,
                  produtoUrl: `https://br.openfoodfacts.org/produto/${ean}`,
                  license: 'CC BY-SA',
                  offNome: p.product_name ?? '',
                  offQuantity: p.quantity ?? '',
                  marca: p.brands ?? '',
                },
              }
            : { status: 'sem-foto', regras: REGRAS, ean, em: new Date().toISOString(), motivo };
        if (motivo) motivos[motivo.replace(/\(.*\)/, '')] = (motivos[motivo.replace(/\(.*\)/, '')] ?? 0) + 1;
      } catch (e) {
        erros++;
        console.warn(`falha EAN ${ean}: ${e instanceof Error ? e.message : e}`);
      }
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  await trab();
  await mkdir(path.dirname(CACHE_PATH), { recursive: true });
  await writeFile(CACHE_PATH, JSON.stringify(cache, null, 1) + '\n');

  const atual = await ler(IMAGENS_PATH, { version: 1, imagens: {} });
  const imagens = { ...(atual.imagens ?? {}) };
  let novas = 0;
  for (const [k] of itens) {
    const c = cache.entries[k];
    if (c?.status === 'achou' && !imagens[k]) {
      imagens[k] = c.match;
      novas++;
    }
  }
  await writeFile(IMAGENS_PATH, JSON.stringify({ ...atual, atualizadoEm: new Date().toISOString(), imagens }) + '\n');
  console.log(JSON.stringify({ consultados: i, erros, interrompidoPorTempo: interrompido, fotosNovasPorEan: novas, semFotoMotivos: motivos }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
