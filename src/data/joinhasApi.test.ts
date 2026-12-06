import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contagemExibida, criarBatcher, obterDeviceId, novoUuid, type JoinhaServidor } from './joinhasApi';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function armazenamentoFalso(inicial: Record<string, string> = {}) {
  const m = new Map(Object.entries(inicial));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}

describe('deviceId', () => {
  it('gera um uuid v4 e reaproveita o mesmo nas próximas vezes', () => {
    const st = armazenamentoFalso();
    const a = obterDeviceId(st);
    expect(a).toMatch(UUID);
    expect(obterDeviceId(st)).toBe(a);
    expect(st.m.get('odb:deviceId')).toBe(a);
  });

  it('troca um valor inválido guardado por um uuid novo', () => {
    const st = armazenamentoFalso({ 'odb:deviceId': 'lixo' });
    expect(obterDeviceId(st)).toMatch(UUID);
  });

  it('não quebra se o storage lança erro', () => {
    const quebrado = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } };
    expect(obterDeviceId(quebrado)).toMatch(UUID);
    expect(novoUuid()).not.toBe(novoUuid());
  });
});

describe('contagemExibida', () => {
  it('sem servidor mantém o comportamento antigo (catálogo + seu voto)', () => {
    expect(contagemExibida(10, undefined, false)).toBe(10);
    expect(contagemExibida(10, undefined, true)).toBe(11);
  });

  it('soma os joinhas do servidor sem contar o seu voto duas vezes', () => {
    expect(contagemExibida(10, { total: 3, meu: true }, true)).toBe(13);
    expect(contagemExibida(10, { total: 3, meu: false }, false)).toBe(13);
  });

  it('o voto local ainda não sincronizado entra na hora; a retirada também', () => {
    expect(contagemExibida(10, { total: 3, meu: false }, true)).toBe(14);
    expect(contagemExibida(10, { total: 3, meu: true }, false)).toBe(12);
    expect(contagemExibida(0, { total: 0, meu: true }, false)).toBe(0);
  });
});

describe('criarBatcher', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('junta pedidos próximos numa chamada só e deduplica ids', async () => {
    const buscar = vi.fn(async (ids: string[]) => new Map<string, JoinhaServidor>(ids.map((id) => [id, { total: id.length, meu: id === 'bb' }])));
    const carregar = criarBatcher(buscar, 40, 100);
    const ps = [carregar('a'), carregar('bb'), carregar('a')];
    await vi.advanceTimersByTimeAsync(41);
    expect(await Promise.all(ps)).toEqual([{ total: 1, meu: false }, { total: 2, meu: true }, { total: 1, meu: false }]);
    expect(buscar).toHaveBeenCalledTimes(1);
    expect(buscar).toHaveBeenCalledWith(['a', 'bb']);
  });

  it('divide em lotes do tamanho máximo', async () => {
    const buscar = vi.fn(async (ids: string[]) => new Map<string, JoinhaServidor>(ids.map((id) => [id, { total: 0, meu: false }])));
    const carregar = criarBatcher(buscar, 10, 2);
    const ps = ['a', 'b', 'c', 'd', 'e'].map(carregar);
    await vi.advanceTimersByTimeAsync(11);
    await Promise.all(ps);
    expect(buscar.mock.calls.map((c) => c[0])).toEqual([['a', 'b'], ['c', 'd'], ['e']]);
  });

  it('rejeita os pedidos do lote se a API falhar (a tela cai no valor local)', async () => {
    const carregar = criarBatcher(async () => { throw new Error('API 500'); }, 10, 100);
    const p = carregar('x');
    const r = expect(p).rejects.toThrow('API 500');
    await vi.advanceTimersByTimeAsync(11);
    await r;
  });
});
