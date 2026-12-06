import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function armazenamento() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
}

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });
const usuario = { id: 'u1', email: 'ana@exemplo.com', nome: 'Ana Souza', foto: null, nivel: 'cadastrado', pontos: 0, emailVerificado: false, temSenha: true };

async function carregar() {
  vi.resetModules();
  vi.stubEnv('VITE_API_URL', 'https://api.teste');
  vi.stubGlobal('localStorage', armazenamento());
  return import('./contaApi');
}

describe('login com e-mail e senha (cliente da API)', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('cadastro: manda nome/e-mail/senha, guarda a sessão e devolve o usuário sem confirmar', async () => {
    const api = await carregar();
    const fetchMock = vi.fn().mockResolvedValue(resposta(200, { token: 'tok', expiraEm: new Date(Date.now() + 60_000).toISOString(), usuario, emailEnviado: true }));
    vi.stubGlobal('fetch', fetchMock);
    const r = await api.cadastrarApi({ nome: ' Ana Souza ', email: ' ana@exemplo.com ', senha: 'senha-forte-1' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.teste/api/auth/cadastro');
    expect(JSON.parse(init.body as string)).toEqual({ nome: 'Ana Souza', email: 'ana@exemplo.com', senha: 'senha-forte-1' });
    expect(r.emailEnviado).toBe(true);
    expect(api.lerSessao()).toMatchObject({ token: 'tok', usuarioId: 'u1' });
    expect(api.paraAuthUser(r)).toEqual({ nome: 'Ana Souza', email: 'ana@exemplo.com', provedor: 'email', nivel: 'cadastrado', emailVerificado: false });
  });

  it('entrar: sessão guardada; erro da API vira mensagem em português e não guarda sessão', async () => {
    const api = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(401, { erro: 'E-mail ou senha incorretos.', codigo: 'CREDENCIAIS_INVALIDAS' })));
    await expect(api.entrarComEmailApi({ email: 'ana@exemplo.com', senha: 'errada-errada' })).rejects.toMatchObject({ status: 401, codigo: 'CREDENCIAIS_INVALIDAS', message: 'E-mail ou senha incorretos.' });
    expect(api.lerSessao()).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(200, { token: 't2', expiraEm: new Date(Date.now() + 60_000).toISOString(), usuario })));
    await api.entrarComEmailApi({ email: 'ana@exemplo.com', senha: 'senha-forte-1' });
    expect(api.lerSessao()?.token).toBe('t2');
  });

  it('erros: validação (detalhes), muitas tentativas, servidor e rede', async () => {
    const api = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(400, { erro: 'Parâmetros inválidos', detalhes: [{ campo: 'senha', mensagem: 'A senha precisa ter pelo menos 8 caracteres.' }] })));
    await expect(api.esqueciSenhaApi('a@b.com')).rejects.toMatchObject({ message: 'A senha precisa ter pelo menos 8 caracteres.' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(429, { erro: 'x', codigo: 'MUITAS_REQUISICOES' })));
    await expect(api.esqueciSenhaApi('a@b.com')).rejects.toMatchObject({ status: 429, message: expect.stringContaining('Muitas tentativas') });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(500, { erro: 'Erro interno' })));
    await expect(api.esqueciSenhaApi('a@b.com')).rejects.toMatchObject({ message: expect.stringContaining('servidor') });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')));
    await expect(api.esqueciSenhaApi('a@b.com')).rejects.toMatchObject({ codigo: 'REDE' });
  });

  it('409 de e-mail já cadastrado traz a orientação do servidor', async () => {
    const api = await carregar();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(resposta(409, { erro: 'Já existe uma conta com este e-mail.', codigo: 'EMAIL_JA_CADASTRADO' })));
    await expect(api.cadastrarApi({ nome: 'Ana', email: 'ana@exemplo.com', senha: 'senha-forte-1' })).rejects.toMatchObject({ codigo: 'EMAIL_JA_CADASTRADO' });
  });

  it('redefinir senha devolve a sessão; confirmar e-mail manda o token; reenviar exige sessão', async () => {
    const api = await carregar();
    const f = vi.fn().mockResolvedValueOnce(resposta(200, { token: 't3', expiraEm: new Date(Date.now() + 60_000).toISOString(), usuario: { ...usuario, emailVerificado: true } }));
    vi.stubGlobal('fetch', f);
    const r = await api.redefinirSenhaApi('tok-redef', 'senha-nova-123');
    expect(JSON.parse((f.mock.calls[0] as [string, RequestInit])[1].body as string)).toEqual({ token: 'tok-redef', senha: 'senha-nova-123' });
    expect(api.paraAuthUser(r).emailVerificado).toBe(true);
    const g = vi.fn().mockResolvedValueOnce(resposta(200, { ok: true, jaConfirmado: false, email: 'ana@exemplo.com' }));
    vi.stubGlobal('fetch', g);
    expect(await api.confirmarEmailApi('tok-conf')).toMatchObject({ ok: true, email: 'ana@exemplo.com' });
    const h = vi.fn().mockResolvedValueOnce(resposta(200, { ok: true, jaConfirmado: false, emailEnviado: true }));
    vi.stubGlobal('fetch', h);
    await api.reenviarConfirmacaoApi();
    expect((h.mock.calls[0] as [string, RequestInit])[1].headers).toMatchObject({ authorization: 'Bearer t3' });
    api.limparSessao();
    await expect(api.reenviarConfirmacaoApi()).rejects.toThrow();
  });

  it('sem VITE_API_URL o login por e-mail avisa que não está disponível', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_API_URL', '');
    const api = await import('./contaApi');
    await expect(api.entrarComEmailApi({ email: 'a@b.com', senha: 'x' })).rejects.toMatchObject({ codigo: 'SEM_API' });
  });

  it('validação local de e-mail e senha', async () => {
    const api = await carregar();
    expect(api.emailValido('ana@exemplo.com')).toBe(true);
    expect(api.emailValido('ana@exemplo')).toBe(false);
    expect(api.emailValido(' ')).toBe(false);
    expect(api.erroDeSenha('1234567')).toMatch(/8 caracteres/);
    expect(api.erroDeSenha('12345678')).toBe('');
  });
});
