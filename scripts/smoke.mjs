// Teste de fumaça dos fluxos principais contra o build (vite preview na porta 4173)
import { chromium } from 'playwright';
const BASE = process.env.BASE ?? 'http://localhost:4173';
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const p = await ctx.newPage();
const ok = (m) => console.log('✔', m);
const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));

await p.goto(BASE + '/');
await p.waitForURL('**/boas-vindas'); ok('sem onboarding, / redireciona para /boas-vindas');
await p.getByRole('button', { name: 'Confirmar e começar' }).click();
await p.getByText('Digite o bairro ou o CEP, ou use sua localização.').waitFor(); ok('validação do bairro');
await p.getByPlaceholder('Digite o bairro ou o CEP').fill('Vila Esperança');
await p.getByRole('button', { name: 'Dona Cida' }).click();
await p.getByRole('button', { name: 'Confirmar e começar' }).click();
await p.waitForURL(BASE + '/'); ok('onboarding concluído → Home');

await p.getByRole('button', { name: 'Valeu! (Joinha)' }).first().click();
await p.getByText('15 vizinhos confirmaram').waitFor(); ok('joinha soma confirmação');
await p.getByRole('searchbox').fill('banana');
await p.getByText('2 ofertas encontradas').waitFor(); ok('busca filtra ofertas');
await p.getByRole('searchbox').fill('');
await p.getByRole('button', { name: /Açougue/ }).click();
await p.getByText('2 ofertas encontradas').waitFor(); ok('filtro de categoria');
await p.getByRole('button', { name: /Açougue/ }).click();

await p.goto(BASE + '/oferta/cafe-bv');
await p.getByRole('button', { name: 'Seguir item' }).click();
await p.getByRole('button', { name: 'Seguindo' }).waitFor(); ok('seguir item (salvar)');
await p.getByRole('button', { name: 'Acabou / Divergente' }).click();
await p.getByRole('button', { name: 'Enviar aviso' }).click();
await p.getByRole('button', { name: 'Aviso enviado' }).waitFor(); ok('reporte Acabou/Divergente');
await p.getByPlaceholder(/Comente/).fill('Ainda tem bastante.');
await p.getByRole('button', { name: 'Enviar', exact: true }).click();
await p.getByText('“Ainda tem bastante.”').waitFor(); ok('comentário publicado');

await p.getByRole('navigation').getByText('Lista').click().catch(() => p.goto(BASE + '/lista'));
await p.goto(BASE + '/lista');
await p.getByLabel('Item para comprar').fill('Detergente');
await p.getByRole('button', { name: 'Adicionar' }).click();
await p.getByText('Detergente', { exact: true }).waitFor(); ok('item adicionado à lista com melhor oferta');
await p.getByRole('button', { name: 'Por item' }).click();
await p.getByText(/Boa Vizinhança · melhor preço/).waitFor(); ok('visão por item');
await p.getByRole('checkbox', { name: 'Marcar Arroz 5 kg' }).click();

await p.goto(BASE + '/contribuir');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await p.locator('input[type=file]').nth(1).setInputFiles({ name: 'etiqueta.png', mimeType: 'image/png', buffer: png });
await p.getByText('Passo 2 de 3').waitFor();
await p.getByLabel('Produto').fill('Leite integral 1 L');
await p.getByLabel('Preço').fill('4,79');
await p.getByRole('button', { name: 'Continuar' }).click();
await p.getByRole('checkbox').check();
await p.getByRole('button', { name: 'Publicar oferta' }).click();
await p.waitForURL('**/oferta/u-*');
await p.getByText('Foto da comunidade').first().waitFor(); ok('contribuição publicada com selo Foto da comunidade');

await p.goto(BASE + '/perfil');
await p.getByText('1.142 pontos').waitFor(); ok('pontos: 1120 + 2 joinha + 5 comentário + 15 foto = 1.142');
await p.goto(BASE + '/mercado/boa-vizinhanca');
await p.getByText('Ofertas ativas (9)').waitFor(); ok('oferta nova aparece no perfil do mercado');
await p.getByRole('tab', { name: 'Avaliações da comunidade' }).click();
await p.getByText(/Atendimento atencioso/).waitFor(); ok('aba de avaliações');
await p.reload();
await p.getByText('Ofertas ativas (9)').waitFor(); ok('estado persiste após recarregar (localStorage)');

const man = await (await p.request.get(BASE + '/manifest.webmanifest')).json();
ok(`manifest: ${man.name}, ${man.icons.length} ícones, display=${man.display}`);
const sw = await p.request.get(BASE + '/sw.js'); ok(`sw.js HTTP ${sw.status()}`);
await p.goto(BASE + '/');
await p.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 15000 }).catch(() => {});
await p.reload(); await p.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 15000 });
ok('service worker controlando a página');
await ctx.setOffline(true);
await p.goto(BASE + '/mapa');
await p.getByText('Mercadinho Boa Vizinhança').waitFor(); ok('abre offline (/mapa) pelo cache do service worker');
await ctx.setOffline(false);
console.log(erros.length ? 'ERROS: ' + erros.join(' | ') : 'sem erros de console');
await b.close();
