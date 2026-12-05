import { describe, expect, it } from 'vitest';
import { c } from '../theme';
import { corPinoLoja, ehCamadaPoiRuido, inicialLoja } from './mapaPin';

describe('mapaPin helpers', () => {
  it('extrai a inicial da rede ou do nome sem prefixos genéricos', () => {
    expect(inicialLoja({ rede: 'Assaí', nomeCurto: 'Assaí Ana Costa', nome: 'Assaí Santos Ana Costa' })).toBe('A');
    expect(inicialLoja({ rede: 'Extra', nomeCurto: 'Extra Pedreira', nome: 'Mercado Extra Santos Pedreira' })).toBe('E');
    expect(inicialLoja({ rede: 'Rede Krill', nomeCurto: 'Krill Gonzaga', nome: 'Rede Krill Gonzaga' })).toBe('K');
    expect(inicialLoja({ nomeCurto: 'Supermercado Varandas', nome: 'Supermercado Varandas – Campo Grande' })).toBe('V');
    expect(inicialLoja({ nomeCurto: 'Mercado Babaloo', nome: 'Mercado Babaloo – Marapé' })).toBe('B');
  });

  it('atribui cores do tema por rede e fallback determinístico', () => {
    expect(corPinoLoja({ id: 'assai-santos-ana-costa', rede: 'Assaí', nome: 'Assaí Santos Ana Costa' })).toBe(c.orange);
    expect(corPinoLoja({ id: 'extra-santos-pedreira', rede: 'Extra', nome: 'Mercado Extra Santos Pedreira' })).toBe(c.red);
    expect(corPinoLoja({ id: 'atacadao-santos', rede: 'Atacadão', nome: 'Atacadão Santos' })).toBe(c.green);
    const corGenerica = corPinoLoja({ id: 'mercearia-esquina', nome: 'Mercearia da Esquina' });
    expect([c.orange, c.green, c.navy2, c.red]).toContain(corGenerica);
  });

  it('identifica camadas de POIs/transporte do mapa-base sem ocultar ruas ou bairros', () => {
    expect(ehCamadaPoiRuido({ id: 'poi_transit', type: 'symbol', 'source-layer': 'poi' })).toBe(true);
    expect(ehCamadaPoiRuido({ id: 'poi_r20', type: 'symbol', 'source-layer': 'poi' })).toBe(true);
    expect(ehCamadaPoiRuido({ id: 'bus_stop_label', type: 'symbol', 'source-layer': 'transportation_name' })).toBe(true);
    expect(ehCamadaPoiRuido({ id: 'road_label', type: 'symbol', 'source-layer': 'transportation_name' })).toBe(false);
    expect(ehCamadaPoiRuido({ id: 'place_suburb', type: 'symbol', 'source-layer': 'place' })).toBe(false);
    expect(ehCamadaPoiRuido({ id: 'poi_area', type: 'fill', 'source-layer': 'poi' })).toBe(false);
  });
});
