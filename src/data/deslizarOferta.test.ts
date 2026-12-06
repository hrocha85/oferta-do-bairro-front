import { describe, expect, it } from 'vitest';
import {
  calcularProgressoSwipe,
  decidirAcaoSwipe,
  decidirEixoSwipe,
  DISTANCIA_MIN_FLICK_PX,
  filtrarOfertasVisiveis,
  LIMIAR_FRACAO_LARGURA,
  LIMIAR_TRAVA_HORIZONTAL_PX,
  LIMIAR_VELOCIDADE_FLICK,
  ocultarOfertaNoEstado,
  ofertaEstaOculta,
  restaurarOfertaNoEstado,
  restaurarTodasOfertasNoEstado,
  ROTACAO_MAX_GRAUS,
} from './deslizarOferta';
import { estadoInicial } from './repository';

describe('deslizarOferta — decisão de eixo e ação', () => {
  it('aguarda enquanto o deslocamento está abaixo do limiar de trava', () => {
    expect(decidirEixoSwipe(0, 0)).toBe('aguardar');
    expect(decidirEixoSwipe(LIMIAR_TRAVA_HORIZONTAL_PX - 1, 2)).toBe('aguardar');
    expect(decidirEixoSwipe(-4, LIMIAR_TRAVA_HORIZONTAL_PX - 1)).toBe('aguardar');
  });

  it('trava horizontal quando |dx| > |dy| após o limiar e cede à vertical caso contrário', () => {
    expect(decidirEixoSwipe(LIMIAR_TRAVA_HORIZONTAL_PX, 2)).toBe('horizontal');
    expect(decidirEixoSwipe(-LIMIAR_TRAVA_HORIZONTAL_PX - 4, 8)).toBe('horizontal');
    expect(decidirEixoSwipe(3, LIMIAR_TRAVA_HORIZONTAL_PX)).toBe('vertical');
    expect(decidirEixoSwipe(LIMIAR_TRAVA_HORIZONTAL_PX, LIMIAR_TRAVA_HORIZONTAL_PX)).toBe('vertical');
  });

  it('confirma swipe quando atinge ~30% da largura do card', () => {
    const largura = 300;
    const limiar = largura * LIMIAR_FRACAO_LARGURA;
    expect(decidirAcaoSwipe({ dx: limiar - 1, largura, velocidadePxMs: 0.1 })).toBeNull();
    expect(decidirAcaoSwipe({ dx: limiar, largura, velocidadePxMs: 0.1 })).toBe('direita');
    expect(decidirAcaoSwipe({ dx: -limiar, largura, velocidadePxMs: -0.1 })).toBe('esquerda');
  });

  it('confirma swipe com flick rápido na mesma direção acima da distância mínima', () => {
    const largura = 360;
    expect(
      decidirAcaoSwipe({
        dx: DISTANCIA_MIN_FLICK_PX,
        largura,
        velocidadePxMs: LIMIAR_VELOCIDADE_FLICK,
      }),
    ).toBe('direita');
    expect(
      decidirAcaoSwipe({
        dx: -DISTANCIA_MIN_FLICK_PX,
        largura,
        velocidadePxMs: -LIMIAR_VELOCIDADE_FLICK,
      }),
    ).toBe('esquerda');
  });

  it('ignora flick muito curto ou em direção oposta ao dx', () => {
    const largura = 360;
    expect(
      decidirAcaoSwipe({
        dx: DISTANCIA_MIN_FLICK_PX - 5,
        largura,
        velocidadePxMs: LIMIAR_VELOCIDADE_FLICK + 0.5,
      }),
    ).toBeNull();
    expect(
      decidirAcaoSwipe({
        dx: 40,
        largura,
        velocidadePxMs: -(LIMIAR_VELOCIDADE_FLICK + 0.5),
      }),
    ).toBeNull();
    expect(decidirAcaoSwipe({ dx: 100, largura: 0, velocidadePxMs: 1 })).toBeNull();
  });

  it('calcula progresso e rotação respeitando limite e movimento reduzido', () => {
    const p1 = calcularProgressoSwipe(45, 300, false);
    expect(p1.direcao).toBe('direita');
    expect(p1.progresso).toBeCloseTo(0.5);
    expect(p1.rotacaoDeg).toBeGreaterThan(0);

    const p2 = calcularProgressoSwipe(-500, 300, false);
    expect(p2.direcao).toBe('esquerda');
    expect(p2.progresso).toBe(1);
    expect(p2.rotacaoDeg).toBe(-ROTACAO_MAX_GRAUS);

    const pReduzido = calcularProgressoSwipe(120, 300, true);
    expect(pReduzido.rotacaoDeg).toBe(0);
    expect(pReduzido.progresso).toBe(1);
  });
});

describe('deslizarOferta — estado de ofertas ocultas', () => {
  it('oculta oferta sem duplicar IDs', () => {
    const base = estadoInicial();
    const s1 = ocultarOfertaNoEstado(base, 'of-1');
    expect(s1.ofertasOcultas).toEqual(['of-1']);
    expect(ofertaEstaOculta(s1, 'of-1')).toBe(true);
    expect(ofertaEstaOculta(s1, 'of-2')).toBe(false);

    const s2 = ocultarOfertaNoEstado(s1, 'of-1');
    expect(s2).toBe(s1);
    expect(s2.ofertasOcultas).toEqual(['of-1']);

    const s3 = ocultarOfertaNoEstado(s2, 'of-2');
    expect(s3.ofertasOcultas).toEqual(['of-2', 'of-1']);
  });

  it('restaura oferta individual e restaura todas', () => {
    let s = estadoInicial();
    s = ocultarOfertaNoEstado(s, 'of-1');
    s = ocultarOfertaNoEstado(s, 'of-2');
    s = ocultarOfertaNoEstado(s, 'of-3');

    const sem2 = restaurarOfertaNoEstado(s, 'of-2');
    expect(sem2.ofertasOcultas).toEqual(['of-3', 'of-1']);

    // Restaurar ID inexistente mantém referência
    expect(restaurarOfertaNoEstado(sem2, 'nao-existe')).toBe(sem2);

    const limpo = restaurarTodasOfertasNoEstado(sem2);
    expect(limpo.ofertasOcultas).toEqual([]);
    expect(restaurarTodasOfertasNoEstado(limpo)).toBe(limpo);
  });

  it('filtra ofertas visíveis removendo IDs ocultos', () => {
    const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(filtrarOfertasVisiveis(lista, [])).toBe(lista);
    expect(filtrarOfertasVisiveis(lista, ['b']).map((x) => x.id)).toEqual(['a', 'c']);
    expect(filtrarOfertasVisiveis(lista, ['a', 'b', 'c'])).toEqual([]);
  });
});
