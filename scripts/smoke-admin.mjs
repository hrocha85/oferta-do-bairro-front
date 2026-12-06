// Fumaça do painel de administração contra o build (vite preview) com a API SIMULADA (todos os dados são de exemplo).
// Uso: VITE_API_URL=https://api.exemplo.test npm run build && npx vite preview --port 4173 &  node scripts/smoke-admin.mjs
// Opcional: SHOTS=/pasta para salvar os screenshots (mobile 390x844).
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const API = process.env.API ?? 'https://api.exemplo.test';
const SHOTS = process.env.SHOTS;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ok = (m) => console.log('✔', m);
const falhas = [];
const erros = [];

const SESSAO = { token: 'token-de-exemplo', expiraEm: '2999-01-01T00:00:00Z', usuarioId: 'u-admin' };
const usuario = (nivel) => ({ id: 'u-admin', email: 'admin@exemplo.test', nome: 'Admin (exemplo)', foto: null, nivel, pontos: 0 });
const estadoRemoto = (nivel) => ({ usuario: usuario(nivel), lista: [], favoritos: [], ofertasSeguidas: [], ofertasOcultas: [], mercadosSeguidos: [], colaboradoresSeguidos: [], preferencias: {}, atividades: [], reportes: {}, comentarios: [], postagens: [] });

const FOTO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#cfe3ff"/><text x="120" y="110" font-size="22" text-anchor="middle" fill="#0d2a5c" font-family="sans-serif">FOTO</text><text x="120" y="140" font-size="22" text-anchor="middle" fill="#0d2a5c" font-family="sans-serif">DE EXEMPLO</text></svg>`;
const posts = [
  { id: 'p1', nome: '[Exemplo] Arroz branco 5 kg', preco: 24.9, precoDe: 29.9, categoria: 'mercearia', unidade: '5 kg', marca: 'Marca Fictícia', validadeFim: '2026-12-10', mercadoId: 'loja-exemplo-1', mercadoNome: 'Mercado Exemplo Gonzaga', fotoId: 'f1', anonima: false, status: 'pendente', motivoRejeicao: null, criadoEm: '2026-12-05T18:20:00Z', autorNome: 'Maria (exemplo)', autorEmail: 'maria@exemplo.test', distanciaM: 80 },
  { id: 'p2', nome: '[Exemplo] Leite integral 1 L', preco: 4.59, precoDe: null, categoria: 'laticinios', unidade: '1 L', marca: null, validadeFim: null, mercadoId: 'loja-exemplo-2', mercadoNome: 'Supermercado Exemplo Boqueirão', fotoId: null, anonima: true, status: 'pendente', motivoRejeicao: null, criadoEm: '2026-12-05T15:02:00Z', autorNome: 'João (exemplo)', autorEmail: 'joao@exemplo.test', distanciaM: null },
];
const resumo = {
  usuarios: { total: 128, novos7d: 14, bloqueados: 1, porNivel: { cadastrado: 120, colaborador: 5, moderador: 1, lojista: 1, admin: 1 } },
  ofertas: { total: 775, vigentes: 749, pendentes: 3, rejeitadas: 2 },
  lojas: { total: 43, ativas: 43, semHorario: 15, semCoordenada: 1 },
  pendentes: { postagens: 2, fotos: 1, solicitacoes: 2, solicitacoesPorTipo: { 'sou-lojista': 1, verificacao: 1 }, reportes: 3, comentarios: 1, ofertas: 3 },
  joinhas: { total: 940, ultimas24h: 37, deUsuariosLogados: 210 },
  ultimasImportacoes: [{ id: 2, referencia: '2026-12-06', origem: 'exemplo', recebidoEm: '2026-12-06T01:30:00Z', ofertasRecebidas: 790, novas: 15, atualizadas: 120 }, { id: 1, referencia: '2026-12-05', origem: 'exemplo', recebidoEm: '2026-12-05T01:30:00Z', ofertasRecebidas: 775, novas: 775, atualizadas: 0 }],
};
const chamadas = [];

async function simular(page, nivel) {
  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname;
    const json = (corpo, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(corpo) });
    if (req.method() === 'OPTIONS') return json({});
    if (req.method() !== 'GET') chamadas.push(`${req.method()} ${p} ${req.postData() ?? ''}`);
    if (p === '/api/me') return json(estadoRemoto(nivel));
    if (p === '/api/admin/resumo') return json(resumo);
    if (p === '/api/admin/postagens') return json({ itens: u.searchParams.get('status') === 'pendente' ? posts : [] });
    if (p === '/api/admin/fotos') return json({ itens: [{ id: 'f1', tipo: 'fachada', alvoTipo: 'mercado', alvoId: 'loja-exemplo-1', bytes: 245000, status: 'pendente', criadoEm: '2026-12-05T17:00:00Z', usuarioId: 'u2' }] });
    if (p.startsWith('/api/admin/fotos/') && p.endsWith('/arquivo')) return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: FOTO_SVG });
    if (p === '/api/admin/solicitacoes') return json({ itens: [{ id: 7, tipo: 'sou-lojista', usuarioId: 'u3', mercadoId: null, fotoId: null, dados: { nomeLoja: 'Padaria Exemplo', cnpj: '00.000.000/0001-00 (exemplo)', telefone: '(13) 90000-0000' }, status: 'pendente', observacaoAdmin: null, criadoEm: '2026-12-05T12:00:00Z' }] });
    if (p.endsWith('/status')) return json({ alteradas: 1 });
    if (p === '/api/admin/ofertas') return json({ total: 1, porStatus: { pendente: 3, aprovada: 770, rejeitada: 2 }, itens: [{ id: 'o1', nome: '[Exemplo] Café torrado 500 g', marca: null, unidade: '500 g', categoria: 'mercearia', preco: 18.9, precoDe: 22.5, fonte: 'Site', origem: 'exemplo', validadeFim: '2026-12-12', status: 'aprovada', motivoRejeicao: null, mercadoIds: ['a', 'b'] }] });
    if (p === '/api/admin/mercados') return json({ total: 1, itens: [{ id: 'loja-exemplo-1', nome: 'Mercado Exemplo Gonzaga', nomeCurto: 'Exemplo', rede: null, endereco: 'Rua Fictícia, 100 – Santos – SP', horario: '', lat: -23.96, lng: -46.33, ativo: true, ficticio: false, verificado: false, observacao: null, ofertasAprovadas: 12, semHorario: true, contato: {} }] });
    if (p === '/api/admin/usuarios') return json({ total: 1, itens: [{ id: 'u9', email: 'maria@exemplo.test', nome: 'Maria (exemplo)', foto: null, nivel: 'cadastrado', pontos: 40, bloqueado: false, bloqueadoMotivo: null, criadoEm: '2026-12-01T10:00:00Z', ultimoLoginEm: '2026-12-05T10:00:00Z', postagens: 3, joinhas: 8 }] });
    if (p === '/api/admin/importacoes') return json({ total: 1, ofertasRecebidas: 775, ofertasNovas: 775, ultima: '2026-12-06T01:30:00Z', itens: [{ id: 1, referencia: '2026-12-05', origem: 'exemplo', descricao: 'Pacote de exemplo', recebidoEm: '2026-12-06T01:30:00Z', coletadoEm: '2026-12-06T00:30:00Z', lojasRecebidas: 43, ofertasRecebidas: 775, novas: 775, atualizadas: 0, semMudanca: 0, ignoradas: 0, aprovadasAuto: 775, ofertasNaColeta: 775 }] });
    if (p === '/api/admin/reportes') return json({ total: 1, itens: [{ id: 1, ofertaId: 'o1__loja', ofertaNome: '[Exemplo] Café torrado 500 g', ofertaPreco: 18.9, motivo: 'divergente', texto: 'No caixa estava mais caro', precoVisto: '21,50', status: 'pendente', criadoEm: '2026-12-05T14:00:00Z', usuarioEmail: 'joao@exemplo.test', usuarioNome: 'João (exemplo)' }] });
    if (p === '/api/admin/comentarios') return json({ total: 0, itens: [] });
    if (req.method() !== 'GET') return json({ ok: true });
    return json({}, 404);
  });
}

async function contexto(nivel, { logado = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', deviceScaleFactor: 2 });
  await ctx.addInitScript(([sessao, user, logado]) => {
    if (logado) {
      localStorage.setItem('oferta-do-bairro:sessao:v1', JSON.stringify(sessao));
      localStorage.setItem('oferta-do-bairro:auth:v1', JSON.stringify(user));
    }
  }, [SESSAO, { nome: 'Admin (exemplo)', email: 'admin@exemplo.test', provedor: 'google', nivel }, logado]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR|google/i.test(m.text()) && erros.push(m.text()));
  await simular(page, nivel);
  return { ctx, page };
}
const checa = (cond, msg) => { if (cond) ok(msg); else { falhas.push(msg); console.log('✘', msg); } };

// 1) deslogado → Sem acesso
{
  const { ctx, page } = await contexto('admin', { logado: false });
  await page.goto(BASE + '/admin');
  await page.getByRole('heading', { name: 'Sem acesso' }).waitFor();
  checa(await page.getByRole('button', { name: 'Entrar com Google' }).isVisible(), 'deslogado vê "Sem acesso" com botão de login Google');
  await ctx.close();
}
// 2) logado sem ser admin → Sem acesso (e sem o botão no Perfil)
{
  const { ctx, page } = await contexto('moderador');
  await page.goto(BASE + '/admin');
  await page.getByRole('heading', { name: 'Sem acesso' }).waitFor();
  checa(!(await page.getByRole('heading', { name: 'Resumo' }).count()), 'não-admin não vê o painel');
  await ctx.close();
}
// 3) admin
{
  const { ctx, page } = await contexto('admin');
  await page.goto(BASE + '/admin');
  await page.getByText('Precisa de você').waitFor();
  checa(await page.getByText('Lojas sem horário').isVisible(), 'resumo carrega');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/admin-resumo.png`, fullPage: false });

  await page.getByRole('tab', { name: /Aprovações/ }).click();
  await page.getByText('[Exemplo] Arroz branco 5 kg').waitFor();
  await page.getByAltText('Foto enviada para moderação').first().waitFor();
  checa(true, 'aprovações: postagem com preview da foto (blob autenticado)');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/admin-aprovacoes.png`, fullPage: false });

  await page.getByRole('button', { name: 'Aprovar' }).first().click();
  await page.getByText('Aprovado.').waitFor();
  checa(chamadas.some((c) => c.startsWith('POST /api/admin/postagens/status') && c.includes('"aprovada"')), 'aprovar postagem chama a API');

  await page.getByRole('button', { name: 'Rejeitar' }).first().click();
  await page.getByRole('dialog').getByText('Rejeitar postagem?').waitFor();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  checa(!chamadas.some((c) => c.includes('"rejeitada"')), 'rejeitar pede confirmação (cancelar não chama a API)');
  await page.getByRole('button', { name: 'Rejeitar' }).first().click();
  await page.getByLabel('Motivo (opcional)').fill('Foto borrada');
  await page.getByRole('dialog').getByRole('button', { name: 'Rejeitar' }).click();
  await page.getByText('Rejeitado.').waitFor();
  checa(chamadas.some((c) => c.includes('"rejeitada"') && c.includes('Foto borrada')), 'rejeitar confirmado envia motivo');

  await page.getByRole('tab', { name: 'Pedidos' }).click();
  await page.getByText('Padaria Exemplo').waitFor(); ok('pedidos (sou lojista) listados');

  for (const [aba, texto] of [['Ofertas', '[Exemplo] Café torrado 500 g'], ['Lojas', 'Mercado Exemplo Gonzaga'], ['Usuários', 'maria@exemplo.test'], ['Importações', 'Pacote 2026-12-05'], ['Denúncias', 'No caixa estava mais caro']]) {
    await page.getByRole('tab', { name: new RegExp(aba) }).click();
    await page.getByText(texto, { exact: false }).first().waitFor();
    ok(`aba ${aba} carrega`);
  }
  await page.getByRole('tab', { name: 'Lojas' }).click();
  await page.getByRole('button', { name: 'Editar' }).first().click();
  await page.getByLabel('Horário de funcionamento').fill('Seg–Sáb 08:00–22:00');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByText('Loja atualizada.').waitFor();
  checa(chamadas.some((c) => c.startsWith('PATCH /api/admin/mercados/loja-exemplo-1') && c.includes('Seg–Sáb')), 'editar horário da loja chama PATCH');

  await page.goto(BASE + '/perfil');
  await page.getByText('Conta e suporte').waitFor();
  await page.getByRole('link', { name: 'Painel de administração' }).waitFor();
  ok('Perfil mostra o atalho para admin');
  await ctx.close();
}
// 4) não-admin não vê o atalho no Perfil
{
  const { ctx, page } = await contexto('cadastrado');
  await page.goto(BASE + '/perfil');
  await page.getByText('Conta e suporte').waitFor();
  checa((await page.getByText('Painel de administração').count()) === 0, 'Perfil não mostra o atalho para não-admin');
  await ctx.close();
}
await b.close();
if (erros.length) console.log('erros de console:', erros.slice(0, 5));
if (falhas.length || erros.length) { console.log('FALHAS:', falhas); process.exit(1); }
console.log('tudo certo');
