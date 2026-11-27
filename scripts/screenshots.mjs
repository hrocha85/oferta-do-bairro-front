// Tira screenshots 390x844 @3x das 8 telas do build servido por `vite preview` (porta 4173)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://localhost:4173';
const OUT = new URL('../screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const telas = [
  ['01-onboarding', '/boas-vindas', false],
  ['02-home', '/', true],
  ['03-mapa', '/mapa', true],
  ['04-detalhe-oferta', '/oferta/cafe-bv', true],
  ['05-lista-compras', '/lista', true],
  ['06-contribuir', '/contribuir', true],
  ['07-perfil-gamificacao', '/perfil', true],
  ['08-perfil-mercado', '/mercado/boa-vizinhanca', true],
];
const chromePath = process.env.CHROME ?? undefined;
const browser = await chromium.launch(chromePath ? { executablePath: chromePath } : {});
for (const [nome, rota, onboard] of telas) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'pt-BR', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/boas-vindas');
  await page.evaluate((onb) => {
    localStorage.clear();
    if (onb) localStorage.setItem('oferta-do-bairro:estado:v1', JSON.stringify({ versao: 1, onboardingFeito: true, bairro: 'Vila Esperança' }));
  }, onboard);
  await page.goto(BASE + rota, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}${nome}.png` });
  console.log('ok', nome);
  await ctx.close();
}
await browser.close();
