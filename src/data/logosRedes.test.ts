import { afterEach, describe, expect, it } from 'vitest';
import { REDES_SEM_LOGO, logoDaLoja, redeIdDaLoja } from './logosRedes';

describe('logosRedes', () => {
  afterEach(() => {
    REDES_SEM_LOGO.clear();
  });

  it('mapeia corretamente todas as redes conhecidas para seus slugs e arquivos', () => {
    expect(logoDaLoja({ id: 'extra-santos-macuco', rede: 'Extra' })).toEqual({
      redeId: 'extra',
      logo: '/logos/extra.webp',
      icone: '/logos/extra.webp',
    });
    expect(logoDaLoja({ id: 'assai-santos', rede: 'Assaí' })).toEqual({
      redeId: 'assai',
      logo: '/logos/assai.svg',
      icone: '/logos/assai-icone.webp',
    });
    expect(logoDaLoja({ id: 'atacadao-santos', rede: 'Atacadão' })).toEqual({
      redeId: 'atacadao',
      logo: '/logos/atacadao.svg',
      icone: '/logos/atacadao-icone.webp',
    });
    expect(logoDaLoja({ id: 'krill-gonzaga', rede: 'Rede Krill' })).toEqual({
      redeId: 'rede-krill',
      logo: '/logos/rede-krill.webp',
      icone: '/logos/rede-krill.webp',
    });
    expect(logoDaLoja({ id: 'varandas-campo-grande', rede: 'Varandas' })).toEqual({
      redeId: 'varandas',
      logo: '/logos/varandas.webp',
      icone: '/logos/varandas-icone.webp',
    });
    expect(logoDaLoja({ id: 'babaloo-marape', rede: 'Babaloo' })).toEqual({
      redeId: 'babaloo',
      logo: '/logos/babaloo.webp',
      icone: '/logos/babaloo.webp',
    });
    expect(logoDaLoja({ id: 'colosso-pompeia', rede: 'Colosso' })).toEqual({
      redeId: 'colosso',
      logo: '/logos/colosso.webp',
      icone: '/logos/colosso-icone.webp',
    });
    expect(logoDaLoja({ id: 'vivalafruta-santos-nebias', rede: 'Viva la Fruta' })).toEqual({
      redeId: 'viva-la-fruta',
      logo: '/logos/viva-la-fruta.webp',
      icone: '/logos/viva-la-fruta.webp',
    });
    expect(logoDaLoja({ id: 'fort-santos', rede: 'Fort Atacadista' })).toEqual({
      redeId: 'fort-atacadista',
      logo: '/logos/fort-atacadista.webp',
      icone: '/logos/fort-atacadista-icone.webp',
    });
  });

  it('retorna null para Mini Extra (nunca usa o logo do Extra)', () => {
    const miniExtra = { id: 'mini-extra-santos-nebias', rede: 'Mini Extra' };
    expect(redeIdDaLoja(miniExtra)).toBe('mini-extra');
    expect(logoDaLoja(miniExtra)).toBeNull();
  });

  it('usa varandas-emporio para a loja emporio-varandas-embare', () => {
    const emporio = { id: 'emporio-varandas-embare', rede: 'Varandas' };
    expect(redeIdDaLoja(emporio)).toBe('varandas-emporio');
    expect(logoDaLoja(emporio)).toEqual({
      redeId: 'varandas-emporio',
      logo: '/logos/varandas-emporio.webp',
      icone: '/logos/varandas-emporio-icone.webp',
    });
  });

  it('respeita REDES_SEM_LOGO para remoção de logo a pedido da rede', () => {
    const extra = { id: 'extra-santos-macuco', rede: 'Extra' };
    expect(logoDaLoja(extra)).not.toBeNull();

    REDES_SEM_LOGO.add('extra');
    expect(logoDaLoja(extra)).toBeNull();

    // Também suporta passar conjunto customizado
    expect(logoDaLoja({ id: 'assai-santos', rede: 'Assaí' }, new Set(['assai']))).toBeNull();
    // Remoção da rede Varandas também oculta a variante Empório
    expect(logoDaLoja({ id: 'emporio-varandas-embare', rede: 'Varandas' }, new Set(['varandas']))).toBeNull();
  });

  it('retorna null para lojas desconhecidas ou sem rede', () => {
    expect(logoDaLoja(undefined)).toBeNull();
    expect(logoDaLoja(null)).toBeNull();
    expect(logoDaLoja({ id: 'mercadinho-esquina' })).toBeNull();
    expect(logoDaLoja({ id: 'outra-loja', rede: 'Rede Desconhecida' })).toBeNull();
  });
});
