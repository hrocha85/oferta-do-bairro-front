import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  locale: 'pt-BR',
  serviceWorkers: 'block',
});

const page = await ctx.newPage();

await page.route('https://brasilapi.com.br/api/cnpj/v1/11222333000181', async (route) => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      cnpj: '11222333000181',
      razao_social: 'MERCADO EXEMPLO LTDA',
      nome_fantasia: 'Mercado Exemplo',
      descricao_situacao_cadastral: 'ATIVA',
      situacao_cadastral: 2,
      logradouro: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      municipio: 'Santos',
      uf: 'SP',
      cep: '11010000',
      codigo_municipio_ibge: 3548500,
    }),
  });
});

await page.goto(`${BASE}/boas-vindas`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem(
    'oferta-do-bairro:estado:v1',
    JSON.stringify({ versao: 1, onboardingFeito: true, bairro: 'Vila Esperança' }),
  );
});

await page.goto(`${BASE}/sou-lojista`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

await page.getByLabel('Nome da loja').fill('Mercado Bairro Feliz');
await page.getByLabel('CNPJ').fill('11.222.333/0001-81');
await page.getByLabel('CNPJ').blur();
await page.waitForTimeout(800);
await page.getByLabel('Nome do responsável').fill('Ana Silva');
await page.getByLabel('WhatsApp / telefone').fill('(13) 99123-4567');
await page.locator('input[type="email"]').fill('ana@mercadoexemplo.com.br');
await page.getByLabel('Endereço').fill('Rua das Flores, 100 · Centro · Santos - SP');
await page.getByLabel('Mensagem (opcional)').fill('Queremos publicar ofertas oficiais da loja.');

await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/sou-lojista-formulario-preenchido.png` });
console.log('ok formulario');

await page.getByRole('button', { name: /Enviar por e-mail|Enviar pedido/ }).click();
await page.waitForTimeout(500);
await page.getByRole('heading', { name: 'Recebemos seu pedido' }).waitFor();
await page.screenshot({ path: `${OUT}/sou-lojista-confirmacao.png` });
console.log('ok confirmacao');

await ctx.close();
await browser.close();