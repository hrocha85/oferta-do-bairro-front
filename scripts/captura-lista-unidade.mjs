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

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const page = await ctx.newPage();

await onboarding(page);
await page.goto(BASE + '/lista');
await page.getByRole('button', { name: 'Por mercado' }).click();

// Itens com oferta em rede Assaí (várias unidades nos JSON públicos)
for (const txt of ['Cerveja', 'Arroz']) {
  await page.getByLabel('Item para comprar').fill(txt);
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.waitForTimeout(200);
}

const cabecalho = page.getByRole('button', { name: /Trocar unidade:/i }).first();
await cabecalho.waitFor({ timeout: 15000 });
await cabecalho.click();
await page.getByRole('dialog').getByText('Escolher unidade').waitFor();
await page.screenshot({ path: path.join(outDir, 'lista-seletor-unidade.png'), fullPage: false });

await browser.close();
console.log('OK', path.join(outDir, 'lista-seletor-unidade.png'));