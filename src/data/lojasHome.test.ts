import { describe, expect, it } from 'vitest';
import { hojeIsoSP } from './tempoSP';
import type { Mercado, Oferta } from './types';
import {
  agruparLojasPorRede,
  bairroDoEndereco,
  chipsLojasVisiveis,
  contarOfertasVigentes,
  filtrarLojasBusca,
  listarLojasFolha,
  montarGruposFolhaLojas,
  nomeCidadePorIbge,
  rotuloBairroCidade,
  rotuloContagemOfertas,
} from './lojasHome';

function diaOffset(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

const hoje = hojeIsoSP();
const ontem = diaOffset(hoje, -1);

const mercado = (parcial: Partial<Mercado> & Pick<Mercado, 'id' | 'nomeCurto'>): Mercado => ({
  nome: parcial.nome ?? parcial.nomeCurto,
  distanciaM: parcial.distanciaM ?? 1000,
  endereco: parcial.endereco ?? 'Rua A, 1 – Centro, Santos – SP, 11010-000',
  abertoAgora: true,
  horario: 'até 22h',
  contato: {},
  ficticio: false,
  ...parcial,
});

const oferta = (id: string, mercadoId: string, extra: Partial<Oferta> = {}): Oferta => ({
  id,
  mercadoId,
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

describe('endereço da loja', () => {
  it('extrai bairro e cidade no padrão do cadastro', () => {
    expect(bairroDoEndereco('Av. Nossa Senhora de Fátima, 298 – Chico de Paula, Santos – SP, 11085-202')).toBe(
      'Chico de Paula',
    );
    expect(
      rotuloBairroCidade({
        cidadeIbge: '3548500',
        endereco: 'Rua Doutor Manoel Tourinho, 60 – Macuco, Santos – SP, 11015-030',
      }),
    ).toBe('Macuco, Santos');
    expect(
      rotuloBairroCidade({
        cidadeIbge: '3551009',
        endereco: 'Avenida Penedo, 585 – Catiapoã, São Vicente – SP, 11370-400',
      }),
    ).toBe('Catiapoã, São Vicente');
  });

  it('cai no nome da cidade pelo IBGE quando o endereço não tem bairro', () => {
    expect(nomeCidadePorIbge('3551009')).toBe('São Vicente');
    expect(nomeCidadePorIbge(undefined)).toBe('Santos');
    expect(bairroDoEndereco('Rua sem recorte, Santos')).toBeUndefined();
    expect(rotuloBairroCidade({ cidadeIbge: '3548500', endereco: 'Rua sem recorte, Santos' })).toBe('Santos');
  });
});

describe('contagem de ofertas vigentes', () => {
  it('ignora vencidas e em revisão', () => {
    const contas = contarOfertasVigentes([
      oferta('a', 'loja-1'),
      oferta('b', 'loja-1', { validadeFim: ontem }),
      oferta('c', 'loja-2', { emRevisao: true }),
      oferta('d', 'loja-3'),
    ]);
    expect(contas.get('loja-1')).toBe(1);
    expect(contas.get('loja-2')).toBeUndefined();
    expect(contas.get('loja-3')).toBe(1);
    expect(rotuloContagemOfertas(1)).toBe('1 oferta');
    expect(rotuloContagemOfertas(0)).toBe('0 ofertas');
    expect(rotuloContagemOfertas(12)).toBe('12 ofertas');
  });
});

describe('chips da fileira', () => {
  const lojas = [
    mercado({ id: 'a', nomeCurto: 'A', distanciaM: 100 }),
    mercado({ id: 'b', nomeCurto: 'B', distanciaM: 200 }),
    mercado({ id: 'c', nomeCurto: 'C', distanciaM: 300 }),
    mercado({ id: 'd', nomeCurto: 'D', distanciaM: 400 }),
    mercado({ id: 'e', nomeCurto: 'E', distanciaM: 500 }),
    mercado({ id: 'f', nomeCurto: 'F', distanciaM: 600 }),
  ];
  const dist = (m: Mercado) => m.distanciaM;

  it('mostra as 5 mais próximas quando nada está selecionado', () => {
    expect(chipsLojasVisiveis(lojas, null, dist).map((m) => m.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('mantém a ordem quando a selecionada já está na fileira', () => {
    expect(chipsLojasVisiveis(lojas, 'c', dist).map((m) => m.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('fixa no começo a loja selecionada que ficou de fora dos chips', () => {
    expect(chipsLojasVisiveis(lojas, 'f', dist).map((m) => m.id)).toEqual(['f', 'a', 'b', 'c', 'd', 'e']);
  });
});

describe('folha de lojas', () => {
  const lojas = [
    mercado({
      id: 'extra-1',
      nomeCurto: 'Extra Ana Costa',
      rede: 'Extra',
      distanciaM: 800,
      endereco: 'Av. Ana Costa, 1 – Gonzaga, Santos – SP, 11060-000',
      cidadeIbge: '3548500',
    }),
    mercado({
      id: 'extra-2',
      nomeCurto: 'Extra Centro',
      rede: 'Extra',
      distanciaM: 200,
      endereco: 'Rua X, 2 – Centro, Santos – SP, 11010-000',
      cidadeIbge: '3548500',
    }),
    mercado({
      id: 'atacadao',
      nomeCurto: 'Atacadão Porto',
      rede: 'Atacadão',
      distanciaM: 400,
      endereco: 'Rua Doutor Manoel Tourinho, 60 – Macuco, Santos – SP, 11015-030',
      cidadeIbge: '3548500',
    }),
    mercado({
      id: 'vazia',
      nomeCurto: 'Mini Extra Aparecida',
      rede: 'Mini Extra',
      distanciaM: 100,
      endereco: 'Rua Y, 3 – Aparecida, Santos – SP, 11035-000',
      cidadeIbge: '3548500',
    }),
  ];
  const ofertas: Oferta[] = [
    oferta('o1', 'extra-1'),
    oferta('o2', 'extra-2'),
    oferta('o3', 'atacadao'),
    oferta('o-vencida', 'vazia', { validadeFim: ontem }),
  ];
  const dist = (m: Mercado) => m.distanciaM;

  it('agrupa por rede, ordena por distância e manda lojas sem oferta vigente para o fim', () => {
    const grupos = montarGruposFolhaLojas(lojas, ofertas, dist);
    expect(grupos.map((g) => g.rede)).toEqual(['Extra', 'Atacadão', 'Mini Extra']);
    expect(grupos[0].itens.map((i) => i.mercado.id)).toEqual(['extra-2', 'extra-1']);
    expect(grupos[2].itens[0].ofertasVigentes).toBe(0);
    expect(grupos[2].itens[0].bairroCidade).toBe('Aparecida, Santos');
  });

  it('filtra por nome, bairro ou rede', () => {
    const itens = listarLojasFolha(lojas, ofertas, dist);
    expect(filtrarLojasBusca(itens, 'macuco').map((i) => i.mercado.id)).toEqual(['atacadao']);
    expect(filtrarLojasBusca(itens, 'EXTRA').map((i) => i.mercado.id)).toEqual(['extra-1', 'extra-2', 'vazia']);
    expect(agruparLojasPorRede(filtrarLojasBusca(itens, 'porto'))[0].rede).toBe('Atacadão');
  });
});
