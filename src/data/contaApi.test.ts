import { describe, expect, it } from 'vitest';
import {
  aplicarEstadoRemoto, estadoParaSincronizar, lerSessao, nivelDoServidor, operacoes, operacoesIniciais, retratar, salvarSessao,
  type EstadoRemoto,
} from './contaApi';
import { estadoInicial } from './repository';
import type { EstadoUsuario, Oferta } from './types';

function armazenamento() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
}

const contrib = (id: string, extra: Partial<Oferta> = {}): Oferta => ({
  id, mercadoId: 'loja-x', nome: 'Café 500 g', preco: 12.9, mediaBairro: 12.9, categoria: 'mercearia', foto: 'comunidade',
  fotoUrl: 'data:image/png;base64,AAAA', fonte: 'Comunidade', confirmacoes: 0, criadaPeloUsuario: true, emRevisao: true, ...extra,
});

const base = (): EstadoUsuario => ({
  ...estadoInicial(),
  bairro: 'Gonzaga',
  favoritos: ['o1', 'o2'],
  lista: [{ id: 'l1', texto: 'Arroz', feito: false }, { id: 'l2', texto: '  ', feito: false }],
  reportes: { o3: 'acabou', o4: { motivo: 'divergente', precoVisto: '9,99' } },
  atividades: [{ id: 'a1', tipo: 'joinha', titulo: 'Joinha: Café', detalhe: '', pontos: 5, quando: 'agora' }],
  comentarios: [{ id: 'c1', ofertaId: 'o1', autor: 'Você', texto: 'Tem bastante', quando: 'agora' }],
  contribuicoes: [contrib('u-1')],
});

const remoto = (extra: Partial<EstadoRemoto> = {}): EstadoRemoto => ({
  usuario: { id: 'u', email: 'a@b.c', nome: 'A', foto: null, nivel: 'admin', pontos: 50 },
  lista: [{ id: 'l1', texto: 'Arroz', feito: false }, { id: 'l9', texto: 'Leite', feito: true, quantidade: 2 }],
  favoritos: ['o1', 'o2', 'o7'], ofertasSeguidas: [], ofertasOcultas: ['o8'], mercadosSeguidos: ['loja-x'], colaboradoresSeguidos: [],
  preferencias: { bairro: 'Boqueirão', onboardingFeito: true },
  atividades: [{ id: 'a1', tipo: 'joinha', titulo: 'Joinha: Café', detalhe: '', pontos: 5, pendente: false, quando: '2026-12-01T00:00:00Z' }, { id: 'a2', tipo: 'foto', titulo: 'Foto', detalhe: '', pontos: 10, pendente: false, quando: '2026-12-02T00:00:00Z' }],
  reportes: { o3: { motivo: 'acabou' }, o5: { motivo: 'outro', texto: 'x' } },
  comentarios: [{ id: 'c1', ofertaId: 'o1', texto: 'Tem bastante' }, { id: 'c2', ofertaId: 'o2', texto: 'Outro aparelho' }],
  postagens: [{ id: 'srv', clienteId: 'u-9', mercadoId: 'loja-x', nome: 'Leite', preco: 4.99, precoDe: null, categoria: 'mercearia', unidade: null, marca: null, validadeFim: null, fotoId: 'f1', anonima: false, status: 'aprovada' }],
  ...extra,
});

describe('sessão', () => {
  it('guarda e lê; ignora vencida', () => {
    const st = armazenamento();
    salvarSessao({ token: 't', expiraEm: new Date(Date.now() + 60_000).toISOString(), usuarioId: 'u' }, st);
    expect(lerSessao(st)?.token).toBe('t');
    salvarSessao({ token: 't', expiraEm: new Date(Date.now() - 1).toISOString(), usuarioId: 'u' }, st);
    expect(lerSessao(st)).toBeNull();
  });
  it('nível do servidor', () => {
    expect(nivelDoServidor('admin')).toBe('admin');
    expect(nivelDoServidor('lojista')).toBe('cadastrado');
  });
});

describe('primeiro login', () => {
  it('manda lista válida, conjuntos, preferências, reportes no formato da API (postagens vão separadas)', () => {
    const p = estadoParaSincronizar(base());
    expect(p.lista).toEqual([{ id: 'l1', texto: 'Arroz', feito: false }]);
    expect(p.reportes).toEqual({ o3: { motivo: 'acabou' }, o4: { motivo: 'divergente', precoVisto: '9,99' } });
    expect(p.preferencias).toMatchObject({ bairro: 'Gonzaga', onboardingFeito: false });
    expect(p).not.toHaveProperty('postagens');
    const ops = operacoesIniciais(base());
    expect(ops).toEqual([{ metodo: 'POST', caminho: '/api/postagens', corpo: expect.objectContaining({ id: 'u-1', fotoUrl: 'data:image/png;base64,AAAA', mercadoId: 'loja-x' }) }]);
  });

  it('aplica o estado da conta: servidor manda em listas e preferências; atividades/comentários/postagens de outros aparelhos entram', () => {
    const e = aplicarEstadoRemoto(base(), remoto());
    expect(e.bairro).toBe('Boqueirão');
    expect(e.lista.map((i) => i.id)).toEqual(['l1', 'l9']);
    expect(e.lista[1].quantidade).toBe(2);
    expect(e.favoritos).toEqual(['o1', 'o2', 'o7']);
    expect(e.ofertasOcultas).toEqual(['o8']);
    expect(e.atividades.map((a) => a.id)).toEqual(['a1', 'a2']);
    expect(e.comentarios.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(e.contribuicoes.map((o) => o.id)).toEqual(['u-1', 'u-9']);
    expect(e.contribuicoes[1]).toMatchObject({ emRevisao: false, fotoUrl: expect.stringContaining('/api/fotos/f1') });
    expect(e.reportes.o5).toEqual({ motivo: 'outro', texto: 'x' });
    expect(e.pontos).toBe(50);
  });
});

describe('depois: só o que mudou', () => {
  it('nada mudou => nenhuma chamada', () => {
    const e = aplicarEstadoRemoto(base(), remoto());
    expect(operacoes(retratar(e), e)).toEqual([]);
  });

  it('lista, salvos, preferências, reportes, atividades, comentários, contribuição e loja nova', () => {
    const e = aplicarEstadoRemoto(base(), remoto());
    const antes = retratar(e);
    const depois: EstadoUsuario = {
      ...e,
      lista: [...e.lista, { id: 'l10', texto: 'Pão', feito: false }],
      favoritos: ['o1'],
      ofertasOcultas: ['o8', 'o11'],
      visaoLista: 'item',
      reportes: { o3: { motivo: 'acabou', texto: 'vazio' } },
      atividades: [...e.atividades, { id: 'a3', tipo: 'reporte', titulo: 'Aviso', detalhe: '', pontos: 3, quando: 'agora' }],
      comentarios: [...e.comentarios, { id: 'c3', ofertaId: 'o1', autor: 'Você', texto: 'Novo', quando: 'agora' }],
      contribuicoes: [contrib('u-2', { fotoUrl: undefined }), ...e.contribuicoes],
      mercadosAdicionados: [{ id: 'loja-n', nome: 'Loja Nova', nomeCurto: 'Nova', distanciaM: 0, lat: -23.9, lng: -46.3, endereco: 'Rua', abertoAgora: true, horario: '', pino: { x: 0, y: 0 }, contato: {}, ficticio: false } as never],
    };
    const ops = operacoes(antes, depois).map((o) => `${o.metodo} ${o.caminho}`);
    expect(ops).toEqual([
      'PUT /api/me/lista',
      'PUT /api/me/marcacoes/favoritos',
      'PUT /api/me/marcacoes/ocultas',
      'PATCH /api/me',
      'PUT /api/me/reportes/o3',
      'DELETE /api/me/reportes/o4',
      'DELETE /api/me/reportes/o5',
      'POST /api/me/atividades',
      'POST /api/me/comentarios',
      'POST /api/locais',
      'POST /api/postagens',
    ]);
    // aplicar o retrato novo zera as diferenças
    expect(operacoes(retratar(depois), depois)).toEqual([]);
  });

  it('não manda contribuição inválida nem item de lista vazio', () => {
    const e = base();
    const antes = retratar({ ...e, contribuicoes: [] });
    const ops = operacoes(antes, { ...e, contribuicoes: [contrib('u-1', { nome: 'x' }), contrib('id com espaço')] });
    expect(ops.filter((o) => o.caminho === '/api/postagens')).toHaveLength(0);
  });
});
