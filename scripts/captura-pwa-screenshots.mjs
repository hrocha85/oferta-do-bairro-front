/**
 * Captura screenshots do fluxo PWA (viewport mobile 390×844).
 * Uso: node scripts/captura-pwa-screenshots.mjs [baseUrl]
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173';
const OUT = '/opt/cursor/artifacts';

async function prepPage(page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('oferta-do-bairro:cookies-ok', '2025-12-05');
    localStorage.removeItem('oferta-do-bairro:pwa.install.dismissed');
    localStorage.removeItem('oferta-do-bairro:auth:v1');
    localStorage.setItem(
      'oferta-do-bairro:compartilhar:v1',
      JSON.stringify({ ultimoDispensarEm: Date.now() }),
    );
    sessionStorage.setItem('oferta-do-bairro:sessao-registrada', '1');
  });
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

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-pwa-install-pill="1"]', { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/pwa-pill-mobile.png`, fullPage: false });

  const openTutorial = async (platform) => {
    await page.evaluate((p) => {
      sessionStorage.setItem('oferta-demo-pwa-platform', p);
    }, platform);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-pwa-install-pill="1"]', { timeout: 15000 });
    await page.getByLabel('Outras opções de instalação').first().click();
    await page.waitForSelector('#pwa-sheet-title', { timeout: 5000 });
    await page.waitForTimeout(350);
  };

  await openTutorial('android');
  await page.screenshot({ path: `${OUT}/pwa-tutorial-android.png`, fullPage: false });

  await openTutorial('ios');
  await page.screenshot({ path: `${OUT}/pwa-tutorial-ios.png`, fullPage: false });

  await browser.close();
  console.log('Screenshots salvos em', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});