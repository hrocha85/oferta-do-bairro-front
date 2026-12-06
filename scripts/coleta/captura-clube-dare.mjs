/**
 * Screenshot 390px do cartão e do detalhe com o selo "Preço Clube Daré".
 * Uso: node scripts/coleta/captura-clube-dare.mjs [baseUrl]
 * Escreve /workspace/varandas-clube.png
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharpAvailable = (() => {
  try {
    require.resolve('sharp');
    return true;
  } catch {
    return false;
  }
})();

const BASE = process.argv[2] ?? 'http://127.0.0.1:4177';
const OUT_DIR = '/tmp/varandas-invest';
const OUT = '/workspace/varandas-clube.png';

const OFERTA = {
  id: 'varandas-pata-negra-dare',
  mercadoIds: ['varandas-campo-grande'],
  nome: 'Vinho espanhol Pata Negra 750 ml',
  preco: 44.9,
  precoDe: 54.9,
  precoClube: 44.9,
  exigeClube: 'Clube Daré',
  mediaBairro: 54.9,
  categoria: 'mercearia',
  foto: 'ia',
  fonte: 'Site',
  fonteUrl: 'https://www.tiendeo.com.br/ofertas-catalogos/supermercados-varandas',
  validade: '31/12',
  validadeInicio: '2026-11-24',
  validadeFim: '2026-12-31',
  confirmacoes: 0,
  unidade: 'garrafa 750 ml',
  marca: 'Pata Negra',
  coletadoEm: '2026-12-06T16:40:00-03:00',
};

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 2,
    locale: 'pt-BR',
    serviceWorkers: 'block',
  });
  await context.route('**/dados/ofertas.json**', async (route) => {
    const res = await route.fetch();
    const list = await res.json();
    const body = JSON.stringify([OFERTA, ...list]);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body,
    });
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    sessionStorage.setItem('oferta-do-bairro:cookies-ok', '2026-12-06');
    sessionStorage.setItem('oferta-do-bairro:sessao-registrada', '1');
    localStorage.setItem(
      'oferta-do-bairro:estado:v1',
      JSON.stringify({ versao: 1, onboardingFeito: true, bairro: 'Campo Grande' }),
    );
    localStorage.setItem(
      'oferta-do-bairro:compartilhar:v1',
      JSON.stringify({ ultimoDispensarEm: Date.now() }),
    );
  });

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const search = page.getByPlaceholder(/buscar|oferta/i).first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('Pata Negra');
    await page.waitForTimeout(700);
  }
  await page.locator('[data-testid="selo-clube-dare"]').first().waitFor({ timeout: 15000 });
  const card = page.locator('.skeuo-ticket').first();
  await card.screenshot({ path: `${OUT_DIR}/card-clube.png` });

  await page.goto(`${BASE}/oferta/varandas-pata-negra-dare__varandas-campo-grande`, { waitUntil: 'networkidle' });
  await page.locator('[data-testid="nota-clube-dare"]').first().waitFor({ timeout: 10000 });
  await page.screenshot({ path: `${OUT_DIR}/detalhe-clube.png` });

  // monta um PNG 390px com cartão + recorte do detalhe
  const { execFileSync } = await import('node:child_process');
  try {
    execFileSync('python3', ['-c', `
from PIL import Image
card=Image.open("${OUT_DIR}/card-clube.png")
det=Image.open("${OUT_DIR}/detalhe-clube.png")
w=390*2  # deviceScaleFactor 2
# recorta o topo do detalhe (preço + selo + nota)
h_det=min(det.height, int(720*2/1))
det=det.crop((0,0,det.width, min(det.height, 1100)))
# escala à mesma largura
def fitw(im, width):
    if im.width==width: return im
    h=int(im.height*width/im.width)
    return im.resize((width,h), Image.Resampling.LANCZOS)
card=fitw(card.convert("RGB"), 390)
det=fitw(det.convert("RGB"), 390)
gap=16
out=Image.new("RGB", (390, card.height+gap+det.height), (245, 239, 224))
out.paste(card,(0,0))
out.paste(det,(0,card.height+gap))
out.save("${OUT}", "PNG", optimize=True)
print("wrote", "${OUT}", out.size)
`])
  } catch (e) {
    console.warn('montage falhou, copiando o detalhe', e);
    execFileSync('cp', [`${OUT_DIR}/detalhe-clube.png`, OUT]);
  }
  await browser.close();
  console.log('OK', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
