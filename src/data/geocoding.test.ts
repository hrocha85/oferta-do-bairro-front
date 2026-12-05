import { describe, expect, it } from 'vitest';
import {
  extrairBairro,
  montarLocalReverseNominatim,
  rotuloBairroCabecalho,
  rotuloLocal,
} from './geocoding';

const ANA_COSTA_SANTOS = {
  place_id: 9167783,
  address: {
    road: 'Avenida Marechal Deodoro',
    suburb: 'Gonzaga',
    city: 'Santos',
    state: 'São Paulo',
    country: 'Brasil',
    country_code: 'br',
  },
  display_name: 'Avenida Marechal Deodoro, Gonzaga, Santos, São Paulo, Região Sudeste, 11060-002, Brasil',
} as const;

/** Resposta em que "Vila Esperança" aparece como village/hamlet (outro município) — não deve virar bairro. */
const VILA_ESPERANCA_EM_VILLAGE = {
  address: {
    neighbourhood: 'Centro',
    village: 'Vila Esperança',
    city: 'Santos',
    state: 'São Paulo',
  },
} as const;

const VILA_ESPERANCA_OUTRA_CIDADE = {
  address: {
    suburb: 'Vila Esperança',
    city: 'Guarujá',
    state: 'São Paulo',
  },
} as const;

describe('extrairBairro', () => {
  it('prioriza suburb > neighbourhood > quarter > city_district', () => {
    expect(
      extrairBairro({
        city_district: 'Distrito',
        quarter: 'Quarter',
        neighbourhood: 'Bairro',
        suburb: 'Gonzaga',
        village: 'Vila Esperança',
        hamlet: 'Aldeia',
      }),
    ).toBe('Gonzaga');
  });

  it('ignora village com nome Vila Esperança quando suburb existe', () => {
    expect(extrairBairro(VILA_ESPERANCA_EM_VILLAGE.address)).toBe('Centro');
  });
});

describe('montarLocalReverseNominatim', () => {
  it('resolve Gonzaga para coordenadas típicas da Av. Ana Costa em Santos', () => {
    const lat = -23.9665;
    const lng = -46.3335;
    const local = montarLocalReverseNominatim(ANA_COSTA_SANTOS, lat, lng);
    expect(local).not.toBeNull();
    expect(local!.cidade).toBe('Santos');
    expect(local!.bairro).toBe('Gonzaga');
    expect(rotuloBairroCabecalho(local!.bairro, local!.cidade)).toBe('Gonzaga');
    expect(rotuloLocal(local!.bairro, local!.cidade)).toBe('Gonzaga · Santos');
  });

  it('fora de Santos/São Vicente exibe só o nome da cidade', () => {
    const local = montarLocalReverseNominatim(VILA_ESPERANCA_OUTRA_CIDADE, -23.99, -46.25);
    expect(local?.cidade).toBe('Guarujá');
    expect(local?.bairro).toBe('Guarujá');
    expect(rotuloBairroCabecalho(local!.bairro, local!.cidade)).toBe('Guarujá');
  });
});