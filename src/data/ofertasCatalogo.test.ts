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
import { ofertaDeClube, rotuloSeloClube, TEXTO_ATIVACAO_CLUBE_DARE } from './clubeDare';
import { ofertaLojaOnline, ROTULO_PRECO_LOJA_ONLINE, TEXTO_PRECO_LOJA_ONLINE } from './lojaOnline';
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

describe('Clube Daré', () => {
  it('propaga precoClube, exigeClube e o preço regular (precoDe) ao expandir', () => {
    const row: OfertaCompactaJson = {
      id: 'vinho-pata-negra',
      mercadoIds: ['varandas-campo-grande', 'varandas-saboo'],
      nome: 'Vinho espanhol Pata Negra 750 ml',
      preco: 44.9,
      precoDe: 54.9,
      precoClube: 44.9,
      exigeClube: 'Clube Daré',
      mediaBairro: 54.9,
      categoria: 'mercearia',
      fonte: 'Site',
      validadeInicio: '2026-11-24',
      validadeFim: '2026-12-31',
    };
    const lojas = [
      { id: 'varandas-campo-grande', rede: 'Varandas', nome: 'Varandas Campo Grande', nomeCurto: 'Varandas' },
      { id: 'varandas-saboo', rede: 'Varandas', nome: 'Varandas Saboó', nomeCurto: 'Varandas' },
    ];
    const ofertas = expandirOfertas([row], lojas);
    expect(ofertas).toHaveLength(2);
    expect(ofertas[0].preco).toBe(44.9);
    expect(ofertas[0].precoDe).toBe(54.9);
    expect(ofertas[0].precoClube).toBe(44.9);
    expect(ofertas[0].exigeClube).toBe('Clube Daré');
    expect(ofertaDeClube(ofertas[0])).toBe(true);
    expect(rotuloSeloClube(ofertas[0])).toBe('Preço Clube Daré');
    expect(TEXTO_ATIVACAO_CLUBE_DARE).toMatch(/CPF/);
    expect(TEXTO_ATIVACAO_CLUBE_DARE).toMatch(/Meus Descontos/);
  });

  it('usa o selo de cashback quando só há cashback do clube', () => {
    expect(rotuloSeloClube({ exigeClube: 'Clube Daré', cashbackClube: 20 })).toBe('Cashback Clube Daré');
    expect(ofertaDeClube({ exigeClube: 'Clube Daré', cashbackClube: 20 })).toBe(true);
    expect(ofertaDeClube({})).toBe(false);
  });
});

describe('Preço da loja online', () => {
  it('propaga lojaOnline ao expandir e não mistura com o selo Clube Daré', () => {
    const row: OfertaCompactaJson = {
      id: 'varandas-online-cafe',
      mercadoIds: ['varandas-campo-grande'],
      nome: 'Café 500 g',
      preco: 12.9,
      precoDe: 15.9,
      lojaOnline: true,
      mediaBairro: 12.9,
      categoria: 'mercearia',
      fonte: 'Site',
      validadeInicio: '2026-11-30',
      validadeFim: '2026-12-10',
    };
    const lojas = [{ id: 'varandas-campo-grande', rede: 'Varandas', nome: 'Varandas Campo Grande', nomeCurto: 'Varandas' }];
    const [o] = expandirOfertas([row], lojas);
    expect(o.lojaOnline).toBe(true);
    expect(ofertaLojaOnline(o)).toBe(true);
    expect(ofertaDeClube(o)).toBe(false);
    expect(ROTULO_PRECO_LOJA_ONLINE).toBe('Preço da loja online');
    expect(TEXTO_PRECO_LOJA_ONLINE).toMatch(/só para compras no site/i);
  });

  it('não mostra o selo de loja online em oferta do Clube Daré, mesmo se lojaOnline vier no pacote', () => {
    expect(ofertaLojaOnline({ lojaOnline: true, exigeClube: 'Clube Daré', precoClube: 44.9 })).toBe(false);
    expect(ofertaDeClube({ lojaOnline: true, exigeClube: 'Clube Daré', precoClube: 44.9 })).toBe(true);
    expect(ofertaLojaOnline({ lojaOnline: true })).toBe(true);
    expect(ofertaLojaOnline({})).toBe(false);
  });
});
