// Teste da busca com sugestões num celular simulado (CPU 4x mais lenta). Uso: node scripts/testar-busca.mjs <url-base> [pasta-prints]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = (process.argv[2] ?? 'http://localhost:4180').replace(/\/$/, '');
const PRINTS = process.argv[3];
if (PRINTS) mkdirSync(PRINTS, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP ofertadobairro.upbase.com.br 209.222.97.72, MAP api.ofertadobairro.upbase.com.br 209.222.97.72', '--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
await ctx.addInitScript(() => {
  localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify({ nome: 'Teste', email: 'teste@example.com', provedor: 'email' }));
  localStorage.setItem('oferta-do-bairro:estado:v1', JSON.stringify({ versao: 1, onboardingFeito: true, bairro: 'Vila Belmiro' }));
  localStorage.setItem('oferta-do-bairro:geo:v1', JSON.stringify({ lat: -23.9527, lng: -46.3375, atualizadaEm: Date.now(), bairroGeocodado: 'Vila Belmiro', cidadeGeocodada: 'Santos' }));
  window.__ev = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ev.push([e.name, e.duration]); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  window.__lt = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true });
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const erros = [];
page.on('pageerror', (e) => erros.push(String(e).slice(0, 200)));
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => /Mostrar mais ofertas/.test(document.body?.innerText ?? ''), null, { timeout: 90000 });
const busca = page.getByRole('searchbox').first();
const contagem = () => page.evaluate(() => (document.body.innerText.match(/(\d+)\s+ofertas?\s+encontrad/i) ?? [])[1] ?? null);
const opcoes = () => page.evaluate(() => [...document.querySelectorAll('[role=option]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
const estavel = async () => {
  let ant = null; let iguais = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const atual = JSON.stringify([await contagem(), await opcoes(), await page.evaluate(() => (document.body.innerText.match(/(Não achei|Você quis dizer)[^\n]*/g) ?? []).join('|'))]);
    if (atual === ant) { if (++iguais >= 2) return; } else iguais = 0;
    ant = atual;
  }
};
const resultados = [];
const ok = (nome, cond, extra) => { resultados.push({ nome, ok: !!cond, extra }); console.log(cond ? 'OK  ' : 'FALHA', nome, extra ?? ''); };
const limpar = async () => { await busca.fill(''); await page.waitForTimeout(250); };

// 1) digitação fluida: tempo de cada tecla até o campo refletir o texto + atraso das tarefas longas
await busca.click();
await page.evaluate(() => { window.__ev.length = 0; window.__lt.length = 0; });
const tempos = [];
for (const ch of 'leide') {
  const t0 = Date.now();
  await page.keyboard.type(ch);
  await page.waitForFunction((n) => document.querySelector('input[type=search]').value.length >= n, tempos.length + 1);
  tempos.push(Date.now() - t0);
  await page.waitForTimeout(150); // ritmo de quem digita rápido
}
await estavel();
const ev = await page.evaluate(() => ({ ev: window.__ev, lt: window.__lt }));
const maxEv = ev.ev.reduce((a, [, d]) => Math.max(a, d), 0);
const maxLt = ev.lt.reduce((a, d) => Math.max(a, d), 0);
console.log('tempo por tecla (ms):', tempos.join(', '), '| maior evento:', Math.round(maxEv), 'ms | maior tarefa longa:', Math.round(maxLt), 'ms | tarefas longas:', ev.lt.length);
const mediana = [...tempos].sort((a, b) => a - b)[Math.floor(tempos.length / 2)];
ok('digitar "Leide": mediana por tecla abaixo de 200 ms (CPU 4x mais lenta)', mediana < 200, mediana + ' ms (pior: ' + Math.max(...tempos) + ' ms)');
ok('nenhum evento de digitação passa de 200 ms de resposta', maxEv < 200, Math.round(maxEv) + ' ms');

// 2) "Leide" sugere Leite
let op = await opcoes();
console.log('sugestões "Leide":', JSON.stringify(op));
ok('"Leide" sugere "Leite"', op.some((t) => /^Leite\b.*\d+ ofertas?$/.test(t)), op[0]);
ok('no máximo 8 sugestões', op.length <= 8 && op.length > 0, op.length);
const n0 = await contagem();
console.log('"Leide" -> ofertas encontradas:', n0, '| aviso:', await page.evaluate(() => (document.body.innerText.match(/Não achei[^\n]*/) ?? [])[0]), '|', await page.evaluate(() => (document.body.innerText.match(/Você quis dizer[^\n]*/) ?? [])[0]));
ok('"Leide" mostra resultados parecidos (não zero)', Number(n0) > 0, n0);
if (PRINTS) await page.screenshot({ path: PRINTS + '/leide-sugestoes.png' });

// 3) tocar na sugestão preenche a busca
await page.locator('[role=option]').first().tap();
await page.waitForTimeout(500);
const valor = await busca.inputValue();
const nLeite = await contagem();
ok('tocar na sugestão preenche o campo com "Leite"', valor === 'Leite', valor);
ok('lista fecha após escolher', (await opcoes()).length === 0);
const contagemSugestao = Number(op.find((t) => /^Leite\b/.test(t))?.match(/(\d+) ofertas?$/)?.[1]);
ok('contagem da sugestão = ofertas encontradas', contagemSugestao === Number(nLeite), contagemSugestao + ' x ' + nLeite);
if (PRINTS) await page.screenshot({ path: PRINTS + '/leite-escolhido.png' });

// 4) outros termos
for (const [digitado, esperado] of [['cafe', 'Café'], ['maca', 'Maçã'], ['uva', 'Uva'], ['arroz', 'Arroz'], ['Leite', 'Leite'], ['iogurt', 'Iogurte']]) {
  await limpar();
  await busca.click();
  await page.keyboard.type(digitado, { delay: 60 });
  await estavel();
  const o = await opcoes();
  const n = await contagem();
  console.log('"' + digitado + '":', n, 'ofertas |', JSON.stringify(o.slice(0, 4)));
  ok('"' + digitado + '" sugere "' + esperado + '"', o.some((t) => t.startsWith(esperado + ' ') || t === esperado), o[0]);
  ok('"' + digitado + '" acha ofertas', Number(n) > 0, n);
}

// 5) teclado
await limpar();
await busca.click();
await page.keyboard.type('caf', { delay: 50 });
await estavel();
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
ok('seta para baixo + Enter escolhe a sugestão', /^Caf/.test(await busca.inputValue()), await busca.inputValue());
await limpar();
await busca.click();
await page.keyboard.type('caf', { delay: 50 });
await estavel();
await page.keyboard.press('Escape');
ok('Esc fecha a lista', (await opcoes()).length === 0);

// 6) zero resultados: "Você quis dizer" (filtro de categoria esconde as ofertas) e termo sem nada parecido
await limpar();
await page.getByRole('button', { name: 'Limpeza', exact: true }).click();
await page.waitForFunction(() => [...document.querySelectorAll('[role=button]')].some((e) => e.textContent === 'Limpeza' && e.getAttribute('aria-pressed') === 'true'));
await page.waitForTimeout(300);
await busca.click();
await page.keyboard.type('Leide', { delay: 50 });
await estavel();
const nz = await contagem();
const qd = await page.evaluate(() => (document.body.innerText.match(/Você quis dizer[^\n]*/) ?? [])[0] ?? null);
console.log('Limpeza + "Leide":', nz, 'ofertas |', qd);
ok('zero com filtro: mostra "Você quis dizer: Leite?"', Number(nz) === 0 && /Você quis dizer:\s*Leite\?/.test(qd ?? ''), qd);
if (PRINTS) await page.screenshot({ path: PRINTS + '/zero-voce-quis-dizer.png' });
await page.getByRole('button', { name: /Você quis dizer/ }).first().click();
await page.waitForTimeout(400);
ok('tocar em "Você quis dizer" preenche a busca', (await busca.inputValue()) === 'Leite', await busca.inputValue());
await page.getByRole('button', { name: 'Limpar', exact: true }).click().catch(() => {});
await limpar();
await busca.click();
await page.keyboard.type('xkcdw', { delay: 50 });
await estavel();
ok('termo sem nada parecido: 0 ofertas e sugere o que existe', Number(await contagem()) === 0 && (await page.getByText('Que tal buscar por:').count()) === 1);
if (PRINTS) await page.screenshot({ path: PRINTS + '/zero-populares.png' });

console.log('erros de página:', erros.length, erros.slice(0, 3));
const falhas = resultados.filter((r) => !r.ok);
console.log(falhas.length ? 'FALHAS: ' + falhas.map((f) => f.nome).join(' | ') : 'TODOS OS TESTES PASSARAM (' + resultados.length + ')');
await browser.close();
process.exit(falhas.length || erros.length ? 1 : 0);
