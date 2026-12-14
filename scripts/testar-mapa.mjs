// Teste do mapa no celular simulado (toque) e com mouse.
// Uso: node scripts/testar-mapa.mjs <url-base> <pasta-capturas>
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = (process.argv[2] ?? 'http://localhost:4191').replace(/\/$/, '');
const OUT = process.argv[3] ?? 'capturas';
mkdirSync(OUT, { recursive: true });

const resultados = [];
const ok = (nome, cond, detalhe = '') => { resultados.push({ nome, ok: !!cond, detalhe }); console.log((cond ? 'OK   ' : 'FALHA'), nome, detalhe); };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function novoContexto({ toque, geo }) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: !!toque, hasTouch: !!toque, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
    ...(geo ? { geolocation: { latitude: -23.9602, longitude: -46.3300 }, permissions: ['geolocation'] } : {}),
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify({ nome: 'Teste Mapa', email: 'mapa@example.com', provedor: 'email' }));
  });
  return ctx;
}

async function abrirMapa(page) {
  await page.goto(BASE + '/mapa', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="painel-mapa"]', { timeout: 60000 });
  await page.waitForSelector('.odb-map-pin, .odb-map-cluster', { timeout: 60000 });
  // o aviso de cookies (primeira visita) fica sobre o carrossel: aceita antes de testar
  await page.getByRole('button', { name: 'Entendi' }).click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(2500);
}

const contarLojasNoMapa = (page) => page.evaluate(() => {
  const pins = document.querySelectorAll('.odb-map-pin').length;
  const grupos = [...document.querySelectorAll('.odb-map-cluster')].reduce((a, e) => a + Number(e.textContent), 0);
  return { pins, grupos, total: pins + grupos, nGrupos: document.querySelectorAll('.odb-map-cluster').length };
});
const estado = (page) => page.getAttribute('[data-testid="painel-mapa"]', 'data-estado');
const caixa = (page, sel) => page.locator(sel).first().boundingBox();

async function arrastarToque(cdp, x, y0, y1, passos = 8, ms = 12) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= passos; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + ((y1 - y0) * i) / passos }] });
    await new Promise((r) => setTimeout(r, ms));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await new Promise((r) => setTimeout(r, 500));
}
async function arrastarHorizontalToque(cdp, y, x0, x1, passos = 8) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= passos; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / passos, y }] });
    await new Promise((r) => setTimeout(r, 12));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await new Promise((r) => setTimeout(r, 500));
}

const sobrepoe = (a, b) => a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

for (const cenario of [{ nome: 'sem-gps', geo: false }, { nome: 'com-gps', geo: true }]) {
  console.log('\n=== Cenário', cenario.nome, '(toque, 390x844) ===');
  const ctx = await novoContexto({ toque: true, geo: cenario.geo });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  await abrirMapa(page);
  const prefixo = OUT + '/' + cenario.nome;

  // 1) Todos os mercados
  const totalLojas = await page.evaluate(async () => (await (await fetch('/dados/lojas.json')).json()).filter((l) => typeof l.lat === 'number' && typeof l.lng === 'number').length);
  const n0 = await contarLojasNoMapa(page);
  ok(cenario.nome + ': todas as lojas aparecem no mapa (pinos + lojas dentro das bolhas)', n0.total === totalLojas, JSON.stringify(n0) + ' de ' + totalLojas);
  ok(cenario.nome + ': chip "Todos" ativo por padrão', (await page.getByRole('button', { name: 'Todos', exact: true }).getAttribute('aria-pressed')) === 'true');
  ok(cenario.nome + ': chip "Até 1 km" inativo por padrão', (await page.getByRole('button', { name: 'Até 1 km', exact: true }).getAttribute('aria-pressed')) === 'false');
  const itens = await page.locator('[role="listitem"]').count();
  ok(cenario.nome + ': carrossel lista todas as lojas', itens === totalLojas, itens + ' itens');
  const dists = await page.locator('[role="listitem"]').evaluateAll((els) => els.map((e) => e.textContent));
  console.log('   primeiras lojas do carrossel:', dists.slice(0, 3).join(' | '));
  const txt = await page.getByTestId('contagem-mercados').textContent();
  ok(cenario.nome + ': texto de contagem', new RegExp(totalLojas + ' mercados no mapa').test(txt ?? ''), txt);
  ok(cenario.nome + ': painel começa recolhido', (await estado(page)) === 'recolhido');
  await page.screenshot({ path: prefixo + '-1-inicial-recolhido.png' });

  // todas as lojas dentro da área visível acima do painel (pinos + bolhas)
  const painel = await caixa(page, '[data-testid="painel-mapa"]');
  const fora = await page.evaluate((topoPainel) => {
    const els = [...document.querySelectorAll('.odb-map-pin, .odb-map-cluster')];
    return els.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > topoPainel + 1 || r.top < 0 || r.left < 0 || r.right > innerWidth; }).length;
  }, painel.y);
  ok(cenario.nome + ': nenhum pino/bolha fica sob o painel recolhido nem fora da tela', fora === 0, fora + ' fora');

  // 2) Abrir arrastando para cima (toque)
  const alca = await caixa(page, '[data-testid="alca-painel"]');
  await arrastarToque(cdp, 195, alca.y + 14, alca.y - 160);
  ok(cenario.nome + ': puxar para cima (toque) abre o painel', (await estado(page)) === 'aberto');
  await page.screenshot({ path: prefixo + '-2-aberto.png' });
  ok(cenario.nome + ': card da loja visível com botões', (await page.getByRole('button', { name: 'Ver ofertas' }).isVisible()) && (await page.getByRole('button', { name: 'Traçar rota' }).isVisible()));

  // 3) Recolher arrastando para baixo (toque) a partir da alça
  const alca2 = await caixa(page, '[data-testid="alca-painel"]');
  await arrastarToque(cdp, 195, alca2.y + 14, alca2.y + 200);
  ok(cenario.nome + ': puxar para baixo (toque) pela alça recolhe', (await estado(page)) === 'recolhido');

  // 4) Abrir e recolher arrastando pelo corpo do card
  await arrastarToque(cdp, 195, (await caixa(page, '[data-testid="alca-painel"]')).y + 14, 300);
  ok(cenario.nome + ': reabre arrastando', (await estado(page)) === 'aberto');
  const titulo = await caixa(page, '[data-testid="painel-mapa"] h2');
  await arrastarToque(cdp, 120, titulo.y + 10, titulo.y + 260);
  ok(cenario.nome + ': puxar para baixo pelo corpo do card recolhe', (await estado(page)) === 'recolhido');

  // 5) Tocar na alça alterna
  await page.getByTestId('alca-painel').tap();
  await page.waitForTimeout(500);
  ok(cenario.nome + ': tocar na alça abre', (await estado(page)) === 'aberto');
  await page.getByTestId('alca-painel').tap();
  await page.waitForTimeout(500);
  ok(cenario.nome + ': tocar na alça de novo recolhe', (await estado(page)) === 'recolhido');

  // 6) Mapa recolhido: arrastar o mapa move os pinos (mapa interativo)
  const pinAntes = await caixa(page, '.odb-map-pin, .odb-map-cluster');
  await arrastarToque(cdp, 195, 330, 430, 10);
  const pinDepois = await caixa(page, '.odb-map-pin, .odb-map-cluster');
  ok(cenario.nome + ': com o painel recolhido o mapa responde ao arrastar', pinAntes && pinDepois && Math.abs(pinDepois.y - pinAntes.y) > 40, `y ${pinAntes?.y?.toFixed(0)} -> ${pinDepois?.y?.toFixed(0)}`);
  await page.screenshot({ path: prefixo + '-3-mapa-arrastado.png' });

  // 7) Carrossel rola na horizontal sem mexer no painel
  const car = page.locator('[role="list"]');
  const sl0 = await car.evaluate((e) => e.scrollLeft);
  const cb = await car.boundingBox();
  await arrastarHorizontalToque(cdp, cb.y + cb.height / 2, 330, 60);
  const sl1 = await car.evaluate((e) => e.scrollLeft);
  ok(cenario.nome + ': carrossel rola na horizontal com o dedo', sl1 > sl0 + 50, sl0.toFixed(0) + ' -> ' + sl1.toFixed(0));
  ok(cenario.nome + ': e o painel continua recolhido', (await estado(page)) === 'recolhido');

  // 8) Bolha: tocar amplia
  const bolha = page.locator('.odb-map-cluster').first();
  if (await bolha.count()) {
    const antes = await contarLojasNoMapa(page);
    await bolha.tap();
    await page.waitForTimeout(1500);
    const dep = await contarLojasNoMapa(page);
    ok(cenario.nome + ': tocar numa bolha amplia e separa as lojas', dep.total === totalLojas && dep.pins > antes.pins, 'pinos ' + antes.pins + ' -> ' + dep.pins);
    await page.screenshot({ path: prefixo + '-4-bolha-ampliada.png' });
  }

  // 9) Tocar num pino seleciona no carrossel e no card e abre o painel; balão/pino não ficam sob o painel
  await abrirMapa(page);
  const pino = page.locator('.odb-map-pin').first();
  if (await pino.count()) {
    const lojaId = await pino.getAttribute('data-loja-id');
    const nome = await pino.getAttribute('aria-label');
    await pino.tap();
    await page.waitForTimeout(1200);
    ok(cenario.nome + ': tocar no pino abre o painel', (await estado(page)) === 'aberto');
    const sel = await page.locator('.odb-map-pin--selected').getAttribute('data-loja-id');
    ok(cenario.nome + ': pino tocado fica selecionado', sel === lojaId, sel + ' vs ' + lojaId);
    const chip = await page.locator('[role="listitem"][aria-pressed="true"]').textContent();
    const card = await page.locator('[data-testid="painel-mapa"] h2').textContent();
    console.log('   pino:', nome, '| carrossel:', chip, '| card:', card);
    const caixaPino = await caixa(page, '.odb-map-pin--selected');
    const cp = await caixa(page, '[data-testid="painel-mapa"]');
    ok(cenario.nome + ': pino e balão ficam inteiros dentro da tela e abaixo da busca', caixaPino.x >= 0 && caixaPino.x + caixaPino.width <= 390 && caixaPino.y >= 120, JSON.stringify(caixaPino));
    ok(cenario.nome + ': pino/balão selecionado não se sobrepõe ao painel aberto', !sobrepoe(caixaPino, cp), JSON.stringify({ pino: caixaPino, painel: cp }));
    const topoNoCentro = await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return e?.closest('.odb-map-pin') ? 'pino' : e?.closest('[data-testid="painel-mapa"]') ? 'painel' : (e?.className?.toString?.() ?? 'outro'); }, { x: caixaPino.x + caixaPino.width / 2, y: caixaPino.y + 20 });
    ok(cenario.nome + ': no ponto do balão o elemento do topo é o pino', topoNoCentro === 'pino', topoNoCentro);
    await page.screenshot({ path: prefixo + '-5-pino-selecionado.png' });
    // sem texto do balão por cima do título do painel
    const tituloCaixa = await caixa(page, '[data-testid="painel-mapa"] h2');
    ok(cenario.nome + ': balão não cobre o título do painel', !sobrepoe(caixaPino, tituloCaixa));
    // recolhe e o pino continua visível e clicável
    await page.getByTestId('alca-painel').tap();
    await page.waitForTimeout(700);
    const cp2 = await caixa(page, '[data-testid="painel-mapa"]');
    const caixaPino2 = await caixa(page, '.odb-map-pin--selected');
    ok(cenario.nome + ': recolhido, o pino selecionado continua visível acima do painel', caixaPino2 && !sobrepoe(caixaPino2, cp2));
    await page.screenshot({ path: prefixo + '-6-pino-recolhido.png' });
  }

  // 9b) Tocar numa loja do carrossel seleciona e atualiza o card
  await page.getByTestId('alca-painel').tap();
  await page.waitForTimeout(500);
  const alvo = page.locator('[role="listitem"]').nth(5);
  const nomeAlvo = (await alvo.textContent()) ?? '';
  await alvo.tap();
  await page.waitForTimeout(1200);
  const marcado = await page.locator('[role="listitem"][aria-pressed="true"]').textContent();
  ok(cenario.nome + ': tocar numa loja do carrossel a seleciona', marcado === nomeAlvo, marcado);
  const pinSel = await page.locator('.odb-map-pin--selected').count();
  ok(cenario.nome + ': a loja do carrossel ganha pino em destaque no mapa', pinSel === 1);
  await page.screenshot({ path: prefixo + '-6b-carrossel-selecionado.png' });

  // 10) Filtro Até 1 km é opcional
  await page.getByRole('button', { name: 'Até 1 km', exact: true }).tap();
  await page.waitForTimeout(1500);
  const n1 = await contarLojasNoMapa(page);
  ok(cenario.nome + ': "Até 1 km" reduz as lojas quando o usuário escolhe', n1.total < totalLojas, JSON.stringify(n1));
  await page.screenshot({ path: prefixo + '-7-ate-1km.png' });
  await page.getByRole('button', { name: 'Todos', exact: true }).tap();
  await page.waitForTimeout(1500);
  const n2 = await contarLojasNoMapa(page);
  ok(cenario.nome + ': "Todos" volta a mostrar todas', n2.total === totalLojas, JSON.stringify(n2));
  ok(cenario.nome + ': sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await ctx.close();
}

// Mouse (sem toque)
{
  console.log('\n=== Mouse (390x844, sem toque) ===');
  const ctx = await novoContexto({ toque: false, geo: false });
  const page = await ctx.newPage();
  await abrirMapa(page);
  const alca = await caixa(page, '[data-testid="alca-painel"]');
  await page.mouse.move(195, alca.y + 14);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(195, alca.y + 14 - i * 18); await page.waitForTimeout(10); }
  await page.mouse.up();
  await page.waitForTimeout(500);
  ok('mouse: arrastar para cima abre o painel', (await estado(page)) === 'aberto');
  const a2 = await caixa(page, '[data-testid="alca-painel"]');
  await page.mouse.move(195, a2.y + 14);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(195, a2.y + 14 + i * 20); await page.waitForTimeout(10); }
  await page.mouse.up();
  await page.waitForTimeout(500);
  ok('mouse: arrastar para baixo recolhe o painel', (await estado(page)) === 'recolhido');
  await page.getByTestId('alca-painel').click();
  await page.waitForTimeout(500);
  ok('mouse: clicar na alça abre', (await estado(page)) === 'aberto');
  await page.getByTestId('alca-painel').click();
  await page.waitForTimeout(500);
  ok('mouse: clicar na alça recolhe', (await estado(page)) === 'recolhido');
  // arrastar o mapa com o mouse
  const antes = await caixa(page, '.odb-map-pin, .odb-map-cluster');
  await page.mouse.move(195, 330); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(195, 330 + i * 10); await page.waitForTimeout(10); }
  await page.mouse.up();
  const depois = await caixa(page, '.odb-map-pin, .odb-map-cluster');
  ok('mouse: arrastar o mapa continua funcionando', Math.abs(depois.y - antes.y) > 40);
  await page.screenshot({ path: OUT + '/mouse-recolhido.png' });
  await ctx.close();
}

// Desktop: o painel inferior não aparece e o mapa mostra todas as lojas
{
  console.log('\n=== Desktop 1280x800 ===');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', locale: 'pt-BR' });
  await ctx.addInitScript(() => localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify({ nome: 'Teste Mapa', email: 'mapa@example.com', provedor: 'email' })));
  const page = await ctx.newPage();
  await page.goto(BASE + '/mapa', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.odb-map-pin, .odb-map-cluster', { timeout: 60000 });
  await page.getByRole('button', { name: 'Entendi' }).click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const total = await page.evaluate(async () => (await (await fetch('/dados/lojas.json')).json()).filter((l) => typeof l.lat === 'number' && typeof l.lng === 'number').length);
  const n = await contarLojasNoMapa(page);
  ok('desktop: todas as lojas no mapa', n.total === total, JSON.stringify(n));
  ok('desktop: painel inferior não é exibido', !(await page.getByTestId('painel-mapa').isVisible()));
  await page.screenshot({ path: OUT + '/desktop.png' });
  await ctx.close();
}

await browser.close();
const falhas = resultados.filter((r) => !r.ok);
console.log('\n' + (resultados.length - falhas.length) + '/' + resultados.length + ' verificações OK');
process.exit(falhas.length ? 1 : 0);
