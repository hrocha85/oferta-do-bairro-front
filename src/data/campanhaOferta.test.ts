import { describe, expect, it } from 'vitest';
import { campanhaDaFonte, listarCampanhas, normalizarCampanha } from './campanhaOferta';

describe('normalizarCampanha', () => {
  it('ignora vazio e só espaços', () => {
    expect(normalizarCampanha(undefined)).toBeUndefined();
    expect(normalizarCampanha(null)).toBeUndefined();
    expect(normalizarCampanha('  ')).toBeUndefined();
    expect(normalizarCampanha('Boa do Dia')).toBe('Boa do Dia');
  });
});

describe('campanhaDaFonte', () => {
  it('usa o campo campanha quando a loja já enviou o nome', () => {
    expect(
      campanhaDaFonte({
        campanha: 'Terça da Feirinha',
        fonteUrl: 'https://exemplo.com/encarte "Outro título"',
      }),
    ).toBe('Terça da Feirinha');
  });

  it('lê o título entre aspas do encarte, inclusive com id na frente', () => {
    expect(
      campanhaDaFonte({
        fonteUrl:
          'https://www.atacadao.com.br/folheto/abc (encarte "Ofertããão Atacadão", pág. 2; listado em https://www.atacadao.com.br/loja/santos)',
      }),
    ).toBe('Ofertããão Atacadão');
    expect(
      campanhaDaFonte({
        fonteUrl:
          'https://www.assai.com.br/ofertas (encarte 177610-883 "Vem pra Feirassaí") – https://exemplo.com/p.jpg',
      }),
    ).toBe('Vem pra Feirassaí');
  });

  it('reconhece Boa do Dia sem aspas e descarta a data do encarte', () => {
    expect(
      campanhaDaFonte({
        fonteUrl:
          'https://www.atacadao.com.br/loja/santos (encarte Boa do Dia 06/12, https://www.atacadao.com.br/folheto/xyz)',
      }),
    ).toBe('Boa do Dia');
  });

  it('lê o título do reel ou do jornal na observação', () => {
    expect(
      campanhaDaFonte({
        fonteUrl: 'https://www.instagram.com/redekrill/reel/abc/',
        observacao: 'Reel "Churras Krill" do Instagram @redekrill (04/12/2026).',
      }),
    ).toBe('Churras Krill');
    expect(
      campanhaDaFonte({
        observacao: 'Jornal "Alerta Tá mais baratô – Especial de Natal"; válido para as lojas Assaí.',
      }),
    ).toBe('Alerta Tá mais baratô – Especial de Natal');
  });

  it('não inventa nome a partir de id, slug ou chamada de produto', () => {
    expect(
      campanhaDaFonte({
        fonteUrl: 'https://www.assai.com.br/ofertas (encarte 177603-739, pág. 3) – https://exemplo.com/campanha-177603.jpeg',
      }),
    ).toBeUndefined();
    expect(
      campanhaDaFonte({
        fonteUrl: 'https://folheteria.clubeextra.com.br/home/sites/mercado/pubs/happy-hour/link_sp/index.html (pág. 1)',
      }),
    ).toBeUndefined();
    expect(campanhaDaFonte({ observacao: '"Oferta imperdível"; leve 350 g pague 330 g' })).toBeUndefined();
    expect(campanhaDaFonte({ fonteUrl: 'https://onlinesim.com.br/colossosupermercado/offers/2 (sku 1571)' })).toBeUndefined();
  });
});

describe('listarCampanhas', () => {
  it('ordena por frequência e depois pelo nome', () => {
    expect(
      listarCampanhas([
        { campanha: 'Semana F (Jundiaí e Baixada Santista)' },
        { campanha: 'Boa do Dia' },
        { campanha: 'Boa do Dia' },
        { campanha: '  ' },
        {},
      ]),
    ).toEqual(['Boa do Dia', 'Semana F (Jundiaí e Baixada Santista)']);
  });
});
