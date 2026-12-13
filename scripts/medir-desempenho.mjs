// Mede o app num celular simulado: CPU 4x mais lenta e rede 4G lenta (562,5 ms RTT, 1,44 Mbps).
// Uso: node scripts/medir-desempenho.mjs <url-base> <saida.json> [execucoes]
// Para o site publicado na box: as regras de DNS apontam *.upbase.com.br para 209.222.97.72.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const BASE = (process.argv[2] ?? 'http://localhost:4180').replace(/\/$/, '');
const SAIDA = process.argv[3] ?? 'medicao.json';
const EXECUCOES = Number(process.argv[4] ?? 3);

const init = () => {
  localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify({ nome: 'Teste Medição', email: 'medicao@example.com', provedor: 'email' }));
  const p = (window.__p = { lt: [], lcp: 0, ev: [], fcp: 0 });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) p.lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) p.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') p.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) p.ev.push([e.name, e.startTime, e.duration]); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
};

const tbt = (lt, ini, fim) => lt.filter(([s]) => s >= ini && s < fim).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
const maiorLt = (lt, ini, fim) => lt.filter(([s]) => s >= ini && s < fim).reduce((a, [, d]) => Math.max(a, d), 0);

async function etapa(page, nome, acao, espera = 1500) {
  try { return await etapaInterna(page, nome, acao, espera); } catch (err) { return { nome, erro: String(err).slice(0, 120), inp: 0, tbt: 0, maiorTarefa: 0, tarefasLongas: 0 }; }
}
async function etapaInterna(page, nome, acao, espera) {
  const ini = await page.evaluate(() => performance.now());
  const t0 = Date.now();
  await Promise.race([acao(), new Promise((_, rej) => setTimeout(() => rej(new Error('tempo')), 20000))]);
  const fimAcao = Date.now() - t0;
  await page.waitForTimeout(espera);
  const r = await page.evaluate((ini) => {
    const p = window.__p; const fim = performance.now();
    return { lt: p.lt.filter(([s]) => s >= ini), ev: p.ev.filter(([, s]) => s >= ini), fim };
  }, ini);
  return { nome, msAcao: fimAcao, inp: r.ev.reduce((a, [, , d]) => Math.max(a, d), 0), tbt: Math.round(tbt(r.lt, ini, r.fim)), maiorTarefa: Math.round(maiorLt(r.lt, ini, r.fim)), tarefasLongas: r.lt.length };
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--host-resolver-rules=MAP ofertadobairro.upbase.com.br 209.222.97.72, MAP api.ofertadobairro.upbase.com.br 209.222.97.72', '--no-sandbox'],
});
const execs = [];
for (let i = 0; i < EXECUCOES; i++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
  await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: (1.44 * 1024 * 1024) / 8, uploadThroughput: (675 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const etapas = [];
  const t0 = Date.now();
  await page.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  await page.waitForFunction(() => /Mostrar mais ofertas/.test((document.body?.innerText ?? "")), null, { timeout: 120000, polling: 250 });
  const msPronto = Date.now() - t0;
  await page.waitForTimeout(3000);
  const carga = await page.evaluate(() => {
    const p = window.__p; const agora = performance.now();
    const rec = performance.getEntriesByType('resource');
    const js = rec.filter((r) => r.name.endsWith('.js'));
    const of = rec.find((r) => r.name.includes('/dados/ofertas.json'));
    return { lcp: p.lcp, fcp: p.fcp, lt: p.lt, agora, jsKB: js.reduce((a, r) => a + r.transferSize, 0) / 1024, jsDecKB: js.reduce((a, r) => a + r.decodedBodySize, 0) / 1024, ofertasFim: of?.responseEnd ?? 0, ofertasKB: (of?.transferSize ?? 0) / 1024, nReq: rec.length };
  });
  const parseMs = await page.evaluate(async () => { const t = await (await fetch('/dados/ofertas.json')).text(); const a = performance.now(); const j = JSON.parse(t); return { ms: performance.now() - a, n: j.length }; });
  const resumoCarga = { msPronto, lcp: Math.round(carga.lcp), fcp: Math.round(carga.fcp), tbt: Math.round(tbt(carga.lt, carga.fcp, carga.agora)), maiorTarefa: Math.round(maiorLt(carga.lt, 0, carga.agora)), tarefasLongas: carga.lt.length,
    tbtAposOfertasJson: Math.round(tbt(carga.lt, carga.ofertasFim, carga.agora)), jsKB: Math.round(carga.jsKB), jsDecKB: Math.round(carga.jsDecKB), ofertasKB: Math.round(carga.ofertasKB), jsonParseMs: Math.round(parseMs.ms), linhasJson: parseMs.n };

  const busca = page.getByRole('searchbox', { name: 'O que você quer comprar hoje?' });
  etapas.push(await etapa(page, 'busca "arroz"', async () => { await busca.click(); await page.keyboard.type('arroz', { delay: 180 }); }, 2500));
  etapas.push(await etapa(page, 'limpar busca', async () => { await page.getByRole('button', { name: 'Limpar busca' }).click(); }));
  etapas.push(await etapa(page, 'chip Hortifrúti', async () => { await page.getByRole('button', { name: 'Hortifrúti' }).click(); }));
  etapas.push(await etapa(page, 'tirar Hortifrúti', async () => { await page.getByRole('button', { name: 'Hortifrúti' }).click(); }));
  etapas.push(await etapa(page, 'chip Mais recentes', async () => { await page.getByRole('button', { name: 'Mais recentes' }).click(); }));
  etapas.push(await etapa(page, 'Mostrar mais', async () => { await page.getByRole('button', { name: /Mostrar mais ofertas/ }).click(); }));
  etapas.push(await etapa(page, 'rolar a lista', async () => { for (let k = 0; k < 15; k++) { await page.mouse.wheel(0, 700); await page.waitForTimeout(120); } }, 800));
  etapas.push(await etapa(page, 'adicionar à lista (estado)', async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.locator('button[aria-label*="lista" i]').first().click({ force: true }); }));
  etapas.push(await etapa(page, 'abrir Ver todas as lojas', async () => { await page.getByRole('button', { name: /Ver todas as lojas/ }).first().click({ force: true }); }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  etapas.push(await etapa(page, 'abrir detalhe', async () => { await page.goto(BASE + '/', { waitUntil: 'commit' }).catch(() => {}); }, 0));
  // detalhe: navegação SPA a partir da Home já carregada
  await page.waitForFunction(() => /Mostrar mais ofertas/.test((document.body?.innerText ?? "")), null, { timeout: 120000, polling: 250 });
  await page.waitForTimeout(2000);
  etapas.pop();
  etapas.push(await etapa(page, 'abrir detalhe', async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.locator('h3, [class*="MuiTypography"]').filter({ hasText: /\w{4,}/ }).nth(0); const card = page.locator('a[href^="/oferta/"], [role="button"]').filter({ hasText: 'R$' }).first(); await card.click({ force: true }); await page.waitForURL(/\/oferta\//, { timeout: 15000 }).catch(() => {}); }));
  const urlDet = page.url();
  etapas.push(await etapa(page, 'voltar para Home', async () => { await page.goBack(); await page.waitForFunction(() => /Mostrar mais ofertas|Todas as ofertas|Ofertas/.test((document.body?.innerText ?? ""))); }));
  etapas.push(await etapa(page, 'abrir Lista', async () => { await page.locator('a[href="/lista"]').first().click({ force: true }); await page.waitForURL(/\/lista/, { timeout: 15000 }).catch(() => {}); }));
  execs.push({ carga: resumoCarga, etapas, urlDet });
  console.log(JSON.stringify(resumoCarga), urlDet);
  for (const e of etapas) console.log('  ', e.nome.padEnd(28), 'INP', Math.round(e.inp), 'TBT', e.tbt, 'maior', e.maiorTarefa, 'n', e.tarefasLongas, e.erro ?? '');
  await ctx.close();
}
await browser.close();
writeFileSync(SAIDA, JSON.stringify(execs, null, 2));
