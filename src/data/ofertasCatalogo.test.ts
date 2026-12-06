import { describe, expect, it } from 'vitest';
import {
  expandirOfertas,
  normalizarValidadeOferta,
  ofertaDesatualizada,
  ofertaVigente,
  ofertaVisivelNoCatalogo,
  rotuloColetadoEm,
  rotuloValidade,
  type OfertaCompactaJson,
} from './ofertasCatalogo';
import type { Oferta } from './types';
import { hojeIsoSP, isoParaDdMm } from './tempoSP';

function diaOffset(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

const hoje = hojeIsoSP();
const ontem = diaOffset(hoje, -1);
const amanha = diaOffset(hoje, 1);

const base = (extra: Partial<Oferta> = {}): Oferta => ({
  id: 'o1',
  mercadoId: 'atacadao-santos',
  nome: 'Arroz 5 kg',
  preco: 18.99,
  mediaBairro: 20,
  categoria: 'mercearia',
  foto: 'ia',
  fonte: 'Site',
  confirmacoes: 0,
  ...extra,
});

describe('ofertaVigente e catálogo visível', () => {
  it('vigente inclui o dia final e esconde o que ainda não começou', () => {
    expect(ofertaVigente(base({ validadeFim: hoje }))).toBe(true);
    expect(ofertaVigente(base({ validadeFim: ontem }))).toBe(false);
    expect(ofertaVigente(base({ validadeInicio: amanha, validadeFim: amanha }))).toBe(false);
  });

  it('vencidas continuam visíveis no catálogo; futuras e em revisão não', () => {
    expect(ofertaVisivelNoCatalogo(base({ validadeFim: ontem }))).toBe(true);
    expect(ofertaDesatualizada(base({ validadeFim: ontem }))).toBe(true);
    expect(ofertaVisivelNoCatalogo(base({ validadeInicio: amanha, validadeFim: amanha }))).toBe(false);
    expect(ofertaVisivelNoCatalogo(base({ emRevisao: true, validadeFim: hoje }))).toBe(false);
  });
});

describe('rotuloValidade', () => {
  it('mostra Só hoje e Preço desatualizado', () => {
    expect(rotuloValidade(base({ validadeFim: hoje }))).toBe('Só hoje');
    expect(rotuloValidade(base({ validadeFim: ontem }))).toBe('Preço desatualizado');
    expect(rotuloValidade(base({ validadeFim: amanha }))).toBe(`Válida até ${isoParaDdMm(amanha)}`);
  });

  it('em hortifruti, Só hoje inclui enquanto durarem os estoques', () => {
    const colosso = base({ mercadoId: 'colosso-pompeia', validadeFim: hoje, validadeEnquantoEstoque: true });
    expect(rotuloValidade(colosso)).toBe('Só hoje · enquanto durarem os estoques');
    expect(rotuloValidade(base({ validadeFim: hoje }), { hortifruti: true })).toBe(
      'Só hoje · enquanto durarem os estoques',
    );
  });

  it('não acrescenta o aviso de estoque em supermercado comum', () => {
    expect(rotuloValidade(base({ validadeFim: hoje }))).toBe('Só hoje');
  });
});

describe('normalizarValidadeOferta (hortifruti)', () => {
  it('sem validade explícita, usa o dia da coleta', () => {
    const o = normalizarValidadeOferta(
      base({
        mercadoId: 'vivalafruta-santos-nebias',
        coletadoEm: `${ontem}T10:00:00-03:00`,
      }),
    );
    expect(o.validadeFim).toBe(ontem);
    expect(o.validadeEnquantoEstoque).toBe(true);
    expect(ofertaDesatualizada(o)).toBe(true);
    expect(rotuloValidade(o)).toBe('Preço desatualizado');
  });

  it('coleta de hoje sem validade vira Só hoje com estoques', () => {
    const o = normalizarValidadeOferta(
      base({
        mercadoId: 'colosso-pompeia',
        coletadoEm: `${hoje}T07:00:00-03:00`,
      }),
    );
    expect(o.validadeFim).toBe(hoje);
    expect(rotuloValidade(o)).toBe('Só hoje · enquanto durarem os estoques');
  });

  it('não altera validade explícita de outro dia', () => {
    const o = normalizarValidadeOferta(
      base({
        mercadoId: 'colosso-pompeia',
        validadeInicio: amanha,
        validadeFim: amanha,
        coletadoEm: `${hoje}T07:00:00-03:00`,
      }),
    );
    expect(o.validadeFim).toBe(amanha);
    expect(o.validadeEnquantoEstoque).toBe(true);
  });

  it('propaga campanha e, se faltar, extrai o título publicado na fonte', () => {
    const comCampo: OfertaCompactaJson = {
      id: 'a1',
      mercadoIds: ['atacadao-santos'],
      nome: 'Arroz 5 kg',
      preco: 18.99,
      mediaBairro: 20,
      categoria: 'mercearia',
      fonte: 'Site',
      campanha: 'Boa do Dia',
      fonteUrl: 'https://www.atacadao.com.br/folheto/x (encarte "Ofertããão Atacadão")',
    };
    const daFonte: OfertaCompactaJson = {
      id: 'a2',
      mercadoIds: ['atacadao-santos'],
      nome: 'Feijão 1 kg',
      preco: 6.99,
      mediaBairro: 7,
      categoria: 'mercearia',
      fonte: 'Site',
      fonteUrl: 'https://www.atacadao.com.br/folheto/x (encarte "Ofertããão Atacadão")',
    };
    const [o1] = expandirOfertas([comCampo]);
    const [o2] = expandirOfertas([daFonte]);
    expect(o1.campanha).toBe('Boa do Dia');
    expect(o2.campanha).toBe('Ofertããão Atacadão');
  });
});

describe('rotuloColetadoEm e expandirOfertas', () => {
  it('formata a data/hora da coleta em São Paulo', () => {
    expect(rotuloColetadoEm({ coletadoEm: `${hoje}T07:02:00-03:00` })).toBe(
      `Coletado em ${isoParaDdMm(hoje)} às 07:02`,
    );
  });

  it('propaga coletadoEm e normaliza hortifruti ao expandir', () => {
    const row: OfertaCompactaJson = {
      id: 'c1',
      mercadoIds: ['colosso-pompeia'],
      nome: 'Banana prata kg',
      preco: 5.99,
      mediaBairro: 5.99,
      categoria: 'hortifruti',
      fonte: 'Site',
      coletadoEm: `${hoje}T06:58:00-03:00`,
    };
    const [o] = expandirOfertas([row], [{ id: 'colosso-pompeia', rede: 'Colosso', nome: 'Colosso', nomeCurto: 'Colosso' }]);
    expect(o.coletadoEm).toBe(`${hoje}T06:58:00-03:00`);
    expect(o.validadeFim).toBe(hoje);
    expect(o.validadeEnquantoEstoque).toBe(true);
  });
});
