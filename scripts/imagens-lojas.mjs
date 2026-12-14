/**
 * Foto real das próprias lojas (Atacadão e Varandas) para public/dados/imagens.json.
 *
 *   node scripts/imagens-lojas.mjs [--max-minutos 8] [--concorrencia 3] [--force]
 *
 * - Timeout de 8 s por requisição, no máximo --concorrencia (padrão 3) requisições ao mesmo tempo, cache em
 *   scripts/cache/imagens-lojas.json e limite de tempo total: se a loja travar, o script grava o que já tem e sai.
 * - Só entra foto quando marca, nome e TAMANHO batem. A chave é "marca::nome@tamanho" (ex.: "bom-coco::leite-de-coco-bom-coco@200ml").
 * - Preserva as entradas do Open Food Facts já existentes em imagens.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chaveProdutoImagem } from './lib/chave-produto.mjs';
import { buscarAtacadao, buscarVarandas, extrairTamanhoProduto } from './lib/imagens-lojas.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OFERTAS_PATH = path.join(ROOT, 'public/dados/ofertas.json');
const IMAGENS_PATH = path.join(ROOT, 'public/dados/imagens.json');
const CACHE_PATH = path.join(__dirname, 'cache/imagens-lojas.json');
/** Versão da regra de casamento: ao mudar, os "sem foto" do cache são reconsultados. */
const REGRAS = 3;
const REVER_SEM_FOTO_DIAS = 7;

const arg = (nome, padrao) => {
  const i = process.argv.indexOf(nome);
  return i >= 0 ? process.argv[i + 1] : padrao;
};
const FORCE = process.argv.includes('--force');
const MAX_MS = Number(arg('--max-minutos', '8')) * 60_000;
const CONC = Math.max(1, Math.min(4, Number(arg('--concorrencia', '3'))));

const ler = async (f, alt) => {
  try {
    return JSON.parse(await readFile(f, 'utf8'));
  } catch {
    return alt;
  }
};

export function chaveImagemLoja(o) {
  const tam = extrairTamanhoProduto(o.nome, o.unidade)?.chave;
  const base = chaveProdutoImagem(o.nome, o.marca);
  return tam ? `${base}@${tam}` : null;
}

async function main() {
  const inicio = Date.now();
  const ofertas = await ler(OFERTAS_PATH, []);
  const cache = await ler(CACHE_PATH, { version: 1, entries: {} });
  const unicos = new Map();
  for (const o of ofertas) {
    if (o.origem !== 'atacadao' && !(o.origem === 'varandas' && o.lojaOnline)) continue;
    const k = chaveImagemLoja(o);
    if (k && !unicos.has(k)) unicos.set(k, o);
  }
  const pendentes = [...unicos].filter(([k]) => {
    const c = cache.entries[k];
    if (FORCE || !c || c.regras !== REGRAS) return true;
    if (c.status === 'achou') return false;
    return Date.now() - Date.parse(c.em) > REVER_SEM_FOTO_DIAS * 86_400_000;
  });
  console.log(`produtos candidatos: ${unicos.size}; a consultar: ${pendentes.length}`);

  let i = 0;
  let consultados = 0;
  let erros = 0;
  let interrompido = false;
  async function trabalhador() {
    while (i < pendentes.length) {
      if (Date.now() - inicio > MAX_MS) {
        interrompido = true;
        return;
      }
      const [k, o] = pendentes[i++];
      try {
        const achou = o.origem === 'atacadao' ? await buscarAtacadao(o) : await buscarVarandas(o);
        cache.entries[k] = achou
          ? { status: 'achou', regras: REGRAS, em: new Date().toISOString(), match: achou }
          : { status: 'sem-foto', regras: REGRAS, em: new Date().toISOString() };
      } catch (e) {
        erros++;
        console.warn(`falha em "${o.nome}": ${e instanceof Error ? e.message : e}`);
      }
      consultados++;
      if (consultados % 25 === 0) console.log(`… ${consultados}/${pendentes.length}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  await Promise.all(Array.from({ length: CONC }, trabalhador));

  await mkdir(path.dirname(CACHE_PATH), { recursive: true });
  await writeFile(CACHE_PATH, JSON.stringify(cache, null, 1) + '\n');

  const atual = await ler(IMAGENS_PATH, { version: 1, fonte: 'Open Food Facts (CC BY-SA)', imagens: {} });
  const imagens = {};
  for (const [k, v] of Object.entries(atual.imagens ?? {})) if (v.license !== 'loja') imagens[k] = v;
  let daLoja = 0;
  for (const [k, c] of Object.entries(cache.entries)) {
    if (c.status === 'achou' && unicos.has(k)) {
      imagens[k] = c.match;
      daLoja++;
    }
  }
  const out = {
    ...atual,
    atualizadoEm: new Date().toISOString(),
    fonte: 'Fotos das lojas (Atacadão, Varandas) e Open Food Facts (CC BY-SA)',
    imagens,
  };
  await writeFile(IMAGENS_PATH, JSON.stringify(out) + '\n');
  console.log(JSON.stringify({ consultados, erros, interrompidoPorTempo: interrompido, fotosDeLojaNoArquivo: daLoja, totalNoArquivo: Object.keys(imagens).length }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
