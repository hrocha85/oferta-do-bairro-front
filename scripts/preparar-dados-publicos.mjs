/**
 * Copia lojas.json e gera ofertas.json deduplicado + meta.json em public/dados/.
 * Fonte: pacote read-only em /cursor/stores/bot/odb-data/<data>/.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const DATA_DIR = process.env.ODB_DATA_DIR ?? '/cursor/stores/bot/odb-data/2026-12-05';
const OUT_DIR = path.join(process.cwd(), 'public', 'dados');

function dedupeKey(o) {
  const ids = [...(o.mercadoIds ?? [o.mercadoId])].sort();
  return JSON.stringify([
    o.nome,
    o.preco,
    o.precoDe ?? null,
    o.validadeFim,
    o.validadeInicio ?? null,
    o.categoria,
    o.fonte,
    o.fonteUrl ?? null,
    ids,
    o.precoClube ?? null,
    o.exigeClube ?? null,
    o.cashbackClube ?? null,
    !!o.lojaOnline,
  ]);
}

/**
 * Id ESTÁVEL do grupo: só o que identifica a oferta (rede/origem, nome com marca e unidade, categoria, tipo de fonte, selo de clube / loja online)
 * mais a primeira loja do grupo. Preço, "de", validade, link do encarte, nome da campanha e a lista de lojas NÃO entram: antes o id era um hash de
 * tudo isso (dedupeKey), então qualquer campo novo no pacote (ou um preço que mudava) trocava o id e a API acumulava ofertas "fantasma"
 * (06/12: 669 das 776 ofertas ganharam id novo quando precoClube/exigeClube/cashbackClube/lojaOnline entraram no hash).
 * Mude esta chave e todos os ids mudam de uma vez: não faça isso sem avisar a API (o `completo: true` do importar limpa o que sobrar).
 */
function chaveEstavel(o) {
  const ids = [...(o.mercadoIds ?? [o.mercadoId])].sort();
  return JSON.stringify([o.origem ?? null, o.nome, o.categoria, o.fonte, o.exigeClube ?? null, !!o.lojaOnline, ids[0] ?? null]);
}

function baseId(o) {
  if (o.id && !o.id.endsWith(`-${o.mercadoId}`)) return o.id;
  const h = createHash('sha1').update(chaveEstavel(o)).digest('hex').slice(0, 12);
  return `oferta-${h}`;
}

/** Dois grupos com a mesma chave estável (mesmo produto/primeira loja com preços ou validades diferentes): ganham -2, -3... em ordem determinística. */
function desempatarIds(grupos) {
  const porId = new Map();
  for (const [k, g] of grupos) (porId.get(g.id) ?? porId.set(g.id, []).get(g.id)).push([k, g]);
  for (const [id, lista] of porId) {
    if (lista.length < 2) continue;
    lista.sort(([ka, a], [kb, b]) => String(a.validadeFim).localeCompare(String(b.validadeFim)) || a.preco - b.preco || ka.localeCompare(kb));
    lista.forEach(([, g], i) => { if (i > 0) g.id = `${id}-${i + 1}`; });
  }
}

async function main() {
  const lojasRaw = await readFile(path.join(DATA_DIR, 'lojas.json'), 'utf8');
  const ofertasRaw = await readFile(path.join(DATA_DIR, 'ofertas.json'), 'utf8');
  const lojas = JSON.parse(lojasRaw);
  const linhas = JSON.parse(ofertasRaw);

  const grupos = new Map();
  for (const row of linhas) {
    const k = dedupeKey(row);
    const mercadoIds = [...new Set(row.mercadoIds ?? [row.mercadoId])];
    if (!grupos.has(k)) {
      const { mercadoId: _m, id: _id, ...rest } = row;
      grupos.set(k, {
        ...rest,
        mercadoIds,
        id: baseId(row),
      });
    } else {
      const g = grupos.get(k);
      g.mercadoIds = [...new Set([...g.mercadoIds, ...mercadoIds])];
    }
  }

  desempatarIds(grupos);
  const ofertasCompactas = [...grupos.values()].sort((a, b) => a.id.localeCompare(b.id));
  const meta = {
    atualizadoEm: new Date().toISOString(),
    fonte: 'Pacote ODB 2026-12-05 (coleta Assaí, Atacadão, Extra, Colosso, Fort, Varandas, Krill, Babaloo)',
    lojas: lojas.length,
    ofertasLinhasApp: linhas.length,
    ofertasUnicas: ofertasCompactas.length,
    formatoOfertas: 'compacto-mercadoIds',
  };

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, 'lojas.json'), JSON.stringify(lojas));
  await writeFile(path.join(OUT_DIR, 'ofertas.json'), JSON.stringify(ofertasCompactas));
  await writeFile(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');

  for (const name of ['lojas.json', 'ofertas.json', 'meta.json']) {
    const st = await import('node:fs/promises').then((fs) => fs.stat(path.join(OUT_DIR, name)));
    console.log(`${name}: ${(st.size / 1024).toFixed(1)} KiB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});