/**
 * Screenshots da Home (lista de ofertas) para validar fotos OFF e hortifrúti.
 * Uso: node scripts/captura-home-imagens.mjs [baseUrl]
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173';
const OUT = '/opt/cursor/artifacts';

async function prepPage(page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('oferta-do-bairro:cookies-ok', '2025-12-05');
    localStorage.setItem(
      'oferta-do-bairro:compartilhar:v1',
      JSON.stringify({ ultimoDispensarEm: Date.now() }),
    );
    sessionStorage.setItem('oferta-do-bairro:sessao-registrada', '1');
  });
}

async function screenshotHome(page, label) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/home-lista-${label}.png`, fullPage: true });
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await prepPage(page);

  await screenshotHome(page, 'topo');

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const search = page.getByPlaceholder(/buscar|oferta/i).first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('Coca');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/home-coca-busca.png`, fullPage: true });
    await search.fill('Nescau');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/home-nescau-busca.png`, fullPage: true });
    await search.fill('Mamão papaia');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/home-mamao-hortifruti.png`, fullPage: true });
    await search.fill('Tomate-salada');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/home-tomate-ia-webp.png`, fullPage: true });
    await search.fill('Alface');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/home-alface-ia-webp.png`, fullPage: true });
  }

  await browser.close();
  console.log('Screenshots em', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});