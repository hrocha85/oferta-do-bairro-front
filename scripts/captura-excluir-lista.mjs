import { chromium } from 'playwright';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const outDir = process.env.OUT ?? '/opt/cursor/artifacts';

async function onboarding(page) {
  await page.goto(BASE + '/');
  if (page.url().includes('/boas-vindas')) {
    await page.getByPlaceholder('Digite o bairro ou o CEP').fill('Vila Esperança');
    await page.getByRole('button', { name: 'Dona Cida' }).click();
    await page.getByRole('button', { name: 'Confirmar e começar' }).click();
    await page.waitForURL(BASE + '/');
  }
}

async function swipeRowLeft(page, textoItem, revealFraction = 0.28) {
  const row = page.locator('[data-lista-swipe-row]').filter({ hasText: textoItem }).first();
  const box = await row.boundingBox();
  if (!box) throw new Error(`row not found: ${textoItem}`);
  const y = box.y + box.height / 2;
  const startX = box.x + box.width * 0.88;
  const endX = box.x + box.width * (1 - revealFraction);
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(endX, y, { steps: 16 });
  await page.mouse.up();
}

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  locale: 'pt-BR',
  hasTouch: true,
});
const page = await ctx.newPage();

await onboarding(page);
await page.goto(BASE + '/lista');
await page.getByLabel('Item para comprar').fill('Banana prata');
await page.getByRole('button', { name: 'Adicionar' }).click();
await page.getByText('Banana prata', { exact: true }).waitFor();
await page.getByLabel('Item para comprar').fill('Arroz 5 kg');
await page.getByRole('button', { name: 'Adicionar' }).click();

await swipeRowLeft(page, 'Banana prata');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(outDir, 'lista-swipe-excluir.png'), fullPage: false });

await page.setViewportSize({ width: 960, height: 844 });
await page.locator('[data-lista-excluir-icone]').first().click();
await page.getByText('Item excluído').waitFor();
await page.screenshot({ path: path.join(outDir, 'lista-snackbar-desfazer.png'), fullPage: false });

await browser.close();
console.log('Screenshots saved to', outDir);