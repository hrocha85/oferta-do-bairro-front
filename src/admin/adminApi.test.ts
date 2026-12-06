import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function armazenamento() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

const SESSAO = { token: 'tok-teste', expiraEm: '2999-01-01T00:00:00Z', usuarioId: 'u1' };

async function carregar() {
  vi.resetModules();
  vi.stubEnv('VITE_API_URL', 'https://api.teste');
  const ls = armazenamento();
  vi.stubGlobal('localStorage', ls);
  ls.setItem('oferta-do-bairro:sessao:v1', JSON.stringify(SESSAO));
  return { api: await import('./adminApi'), conta: await import('../data/contaApi'), ls };
}

const resposta = (status: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

describe('adminApi', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('monta URL ignorando parâmetros vazios', async () => {
    const { api } = await carregar();
    expect(api.montarUrl('/api/admin/ofertas', { status: 'pendente', q: '', vigencia: undefined, limit: 20, offset: 0 })).toBe('https://api.teste/api/admin/ofertas?status=pendente&limit=20&offset=0');
    expect(api.montarUrl('/api/admin/resumo')).toBe('https://api.teste/api/admin/resumo');
  });

  it('GET manda o Bearer da sessão', async () => {
    const { api } = await carregar();
    const f = vi.fn().mockResolvedValue(resposta(200, { ok: 1 }));
    vi.stubGlobal('fetch', f);
    expect(await api.admGet('/api/admin/resumo')).toEqual({ ok: 1 });
    expect((f.mock.calls[0]![1] as RequestInit).headers).toMatchObject({ authorization: 'Bearer tok-teste' });
  });

  it('PATCH/POST envia JSON', async () => {
    const { api } = await carregar();
    const f = vi.fn().mockResolvedValue(resposta(200, { alteradas: 1 }));
    vi.stubGlobal('fetch', f);
    await api.admEnviar('POST', '/api/admin/postagens/status', { ids: ['a'], status: 'aprovada' });
    const init = f.mock.calls[0]![1] as RequestInit;
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"ids":["a"],"status":"aprovada"}');
    expect(init.headers).toMatchObject({ 'content-type': 'application/json' });
  });

  it('401 limpa a sessão; 403 vira SemPermissao; 409 traz a mensagem do servidor', async () => {
    const { api, conta } = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(401, { erro: 'x' })));
    await expect(api.admGet('/api/admin/resumo')).rejects.toBeInstanceOf(conta.SessaoExpirada);
    expect(conta.lerSessao()).toBeNull();

    const o = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(403, { erro: 'Sem permissão.', codigo: 'PROIBIDO' })));
    await expect(o.api.admGet('/api/admin/resumo')).rejects.toBeInstanceOf(o.api.SemPermissao);

    const p = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(409, { erro: 'Não dá para bloquear a própria conta.', codigo: 'PROPRIA_CONTA' })));
    await expect(p.api.admEnviar('PATCH', '/api/admin/usuarios/x', { bloqueado: true })).rejects.toMatchObject({ status: 409, codigo: 'PROPRIA_CONTA', message: 'Não dá para bloquear a própria conta.' });
  });

  it('erros de validação mostram o primeiro detalhe', async () => {
    const { api } = await carregar();
    expect(await api.mensagemDeErro(resposta(400, { erro: 'Parâmetros inválidos', detalhes: [{ campo: 'preco', mensagem: 'Required' }] }))).toEqual({ mensagem: 'Parâmetros inválidos (preco: Required)' });
  });

  it('sem sessão não chama a API', async () => {
    const { api, ls } = await carregar();
    ls.removeItem('oferta-do-bairro:sessao:v1');
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    await expect(api.admGet('/api/admin/resumo')).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });

  it('ehAdmin só vale para nível admin', async () => {
    const { api } = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(200, { usuario: { nivel: 'admin' } })).mockResolvedValueOnce(resposta(200, { usuario: { nivel: 'moderador' } })));
    expect(await api.ehAdmin()).toBe(true);
    expect(await api.ehAdmin()).toBe(false);
  });

  it('foto vem como blob autenticado', async () => {
    const { api } = await carregar();
    const f = vi.fn().mockResolvedValue(new Response(new Blob(['x'], { type: 'image/png' }), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const b = await api.admBlobFoto('abc 1');
    expect(b.size).toBe(1);
    expect(f.mock.calls[0]![0]).toBe('https://api.teste/api/admin/fotos/abc%201/arquivo');
  });
});
