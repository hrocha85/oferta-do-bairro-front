// Diagnóstico da busca num celular simulado. Uso: node scripts/diag-busca.mjs <url-base> [saida.json]
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const BASE = (process.argv[2] ?? 'http://localhost:4180').replace(/\/$/, '');
const SAIDA = process.argv[3];
const termos = ['leite', 'Leite', 'arroz', 'café', 'cafe', 'uva', 'maca', 'Leide'];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome',
  args: ['--host-resolver-rules=MAP ofertadobairro.upbase.com.br 209.222.97.72, MAP api.ofertadobairro.upbase.com.br 209.222.97.72', '--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
await ctx.addInitScript(() => {
  localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify({ nome: 'Teste', email: 'teste@example.com', provedor: 'email' }));
  // Local de teste: Vila Belmiro, Santos.
  localStorage.setItem('oferta-do-bairro:estado:v1', JSON.stringify({ versao: 1, onboardingFeito: true, bairro: 'Vila Belmiro' }));
  localStorage.setItem('oferta-do-bairro:geo:v1', JSON.stringify({ lat: -23.9527, lng: -46.3375, atualizadaEm: Date.now(), bairroGeocodado: 'Vila Belmiro', cidadeGeocodada: 'Santos' }));
});
const page = await ctx.newPage();
const erros = [];
page.on('pageerror', (e) => erros.push(String(e).slice(0, 150)));
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => /ofertas? encontrada|Mostrar mais ofertas/.test(document.body?.innerText ?? ''), null, { timeout: 60000 });
const busca = page.getByRole('searchbox').first();
const lerContagem = () => page.evaluate(() => (document.body.innerText.match(/(\d+)\s+ofertas?\s+encontrad/i) ?? [])[1] ?? null);
const res = [];
async function buscar(t, rotulo) {
  await busca.fill('');
  await page.waitForTimeout(300);
  await busca.fill(t);
  await page.waitForTimeout(1200);
  const n = await lerContagem();
  const sug = await page.evaluate(() => [...document.querySelectorAll('[role=option]')].map((e) => e.textContent?.trim()).slice(0, 10));
  const dq = await page.evaluate(() => (document.body.innerText.match(/Você quis dizer[^\n]*/) ?? [])[0] ?? null);
  res.push({ cenario: rotulo, termo: t, encontradas: n, sugestoes: sug, voceQuisDizer: dq });
}
for (const t of termos) await buscar(t, 'padrao');
// chips de ordem / abas
for (const chip of ['Mais perto', 'Seguindo']) {
  const b = chip === 'Seguindo' ? page.getByRole('tab', { name: /Seguindo/ }).first() : page.getByRole('button', { name: chip }).first();
  if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(500); for (const t of ['leite', 'Leide']) await buscar(t, chip); }
  else res.push({ cenario: chip, erro: 'controle não encontrado' });
}
const topo = await page.evaluate(() => (document.body.innerText.match(/Atualizado[^\n]*/) ?? [])[0] ?? null);
console.log(JSON.stringify({ topo, res, erros }, null, 1));
if (SAIDA) writeFileSync(SAIDA, JSON.stringify({ topo, res, erros }, null, 1));
await page.screenshot({ path: SAIDA ? SAIDA.replace('.json', '.png') : '/tmp/diag.png' });
await browser.close();
