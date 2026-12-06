import { describe, expect, it } from 'vitest';
import { compararOfertasCatalogo, grupoCatalogoOferta, recenciaOferta } from './ordenarOfertas';
import type { Oferta } from './types';
import { hojeIsoSP } from './tempoSP';

function diaOffset(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

const hoje = hojeIsoSP();
const ontem = diaOffset(hoje, -1);

const o = (id: string, extra: Partial<Oferta> = {}): Oferta => ({
  id,
  mercadoId: 'loja-a',
  nome: id,
  preco: 10,
  mediaBairro: 10,
  categoria: 'mercearia',
  foto: 'ia',
  fonte: 'Site',
  confirmacoes: 0,
  validadeFim: hoje,
  ...extra,
});

describe('ordenar ofertas do catálogo', () => {
  it('coloca vencidas depois das vigentes', () => {
    const a = o('nova', { coletadoEm: `${hoje}T08:00:00-03:00` });
    const b = o('velha', { validadeFim: ontem, coletadoEm: `${ontem}T08:00:00-03:00` });
    expect(grupoCatalogoOferta(a)).toBe(0);
    expect(grupoCatalogoOferta(b)).toBe(1);
    expect(compararOfertasCatalogo(a, b, 'preco', () => 0)).toBeLessThan(0);
  });

  it('em Mais recentes, ordena por coletadoEm desc dentro do grupo', () => {
    const a = o('manha', { coletadoEm: `${hoje}T07:00:00-03:00` });
    const b = o('tarde', { coletadoEm: `${hoje}T18:00:00-03:00` });
    expect(recenciaOferta(b)).toBeGreaterThan(recenciaOferta(a));
    expect(compararOfertasCatalogo(b, a, 'recentes', () => 0)).toBeLessThan(0);
  });

  it('em Menor preço, o mais barato vigente vem antes; recência desempata', () => {
    const barato = o('barato', { preco: 5, coletadoEm: `${hoje}T07:00:00-03:00` });
    const caro = o('caro', { preco: 9, coletadoEm: `${hoje}T18:00:00-03:00` });
    const baratoNovo = o('barato-novo', { preco: 5, coletadoEm: `${hoje}T18:00:00-03:00` });
    expect(compararOfertasCatalogo(barato, caro, 'preco', () => 0)).toBeLessThan(0);
    expect(compararOfertasCatalogo(baratoNovo, barato, 'preco', () => 0)).toBeLessThan(0);
  });
});
