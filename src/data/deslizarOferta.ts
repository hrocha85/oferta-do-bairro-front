import type { EstadoUsuario } from './types';

export const LIMIAR_TRAVA_HORIZONTAL_PX = 10;
export const LIMIAR_FRACAO_LARGURA = 0.3;
export const LIMIAR_VELOCIDADE_FLICK = 0.48; // px/ms (~480px/s)
export const DISTANCIA_MIN_FLICK_PX = 24;
export const ROTACAO_MAX_GRAUS = 10;

export type EixoSwipe = 'horizontal' | 'vertical' | 'aguardar';
export type DirecaoSwipe = 'direita' | 'esquerda';

/**
 * Decide se o gesto deve travar no eixo horizontal, ceder à rolagem vertical
 * ou continuar aguardando mais deslocamento.
 */
export function decidirEixoSwipe(dx: number, dy: number): EixoSwipe {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < LIMIAR_TRAVA_HORIZONTAL_PX && absY < LIMIAR_TRAVA_HORIZONTAL_PX) {
    return 'aguardar';
  }
  return absX > absY ? 'horizontal' : 'vertical';
}

export interface EntradaDecisaoSwipe {
  dx: number;
  largura: number;
  velocidadePxMs: number;
}

/**
 * Decide se o deslize atingiu o limiar (~30% da largura) ou foi um flick rápido
 * na mesma direção do deslocamento.
 */
export function decidirAcaoSwipe({ dx, largura, velocidadePxMs }: EntradaDecisaoSwipe): DirecaoSwipe | null {
  if (dx === 0 || largura <= 0) return null;
  const absX = Math.abs(dx);
  const atingiuDistancia = absX >= largura * LIMIAR_FRACAO_LARGURA;
  const mesmaDirecao = Math.sign(velocidadePxMs) === Math.sign(dx);
  const atingiuFlick =
    mesmaDirecao &&
    Math.abs(velocidadePxMs) >= LIMIAR_VELOCIDADE_FLICK &&
    absX >= DISTANCIA_MIN_FLICK_PX;

  if (!atingiuDistancia && !atingiuFlick) return null;
  return dx > 0 ? 'direita' : 'esquerda';
}

export interface ProgressoSwipe {
  direcao: DirecaoSwipe | null;
  /** De 0 a 1 em relação ao limiar de distância (~30% da largura). */
  progresso: number;
  /** Rotação sutil em graus (0 quando movimento reduzido). */
  rotacaoDeg: number;
}

export function calcularProgressoSwipe(dx: number, largura: number, reduzido = false): ProgressoSwipe {
  if (dx === 0 || largura <= 0) {
    return { direcao: null, progresso: 0, rotacaoDeg: 0 };
  }
  const limiar = Math.max(1, largura * LIMIAR_FRACAO_LARGURA);
  const progresso = Math.min(1, Math.abs(dx) / limiar);
  const rotacaoBruta = (dx / largura) * 16;
  const rotacaoDeg = reduzido
    ? 0
    : Math.max(-ROTACAO_MAX_GRAUS, Math.min(ROTACAO_MAX_GRAUS, rotacaoBruta));
  return {
    direcao: dx > 0 ? 'direita' : 'esquerda',
    progresso,
    rotacaoDeg,
  };
}

/** Adiciona um ID de oferta à lista de ocultas no estado do usuário (idempotente). */
export function ocultarOfertaNoEstado(e: EstadoUsuario, ofertaId: string): EstadoUsuario {
  const atuais = e.ofertasOcultas ?? [];
  if (atuais.includes(ofertaId)) return e;
  return { ...e, ofertasOcultas: [ofertaId, ...atuais] };
}

/** Remove um ID de oferta da lista de ocultas no estado do usuário. */
export function restaurarOfertaNoEstado(e: EstadoUsuario, ofertaId: string): EstadoUsuario {
  const atuais = e.ofertasOcultas ?? [];
  if (!atuais.includes(ofertaId)) return e;
  return { ...e, ofertasOcultas: atuais.filter((id) => id !== ofertaId) };
}

/** Restaura todas as ofertas ocultadas pelo usuário. */
export function restaurarTodasOfertasNoEstado(e: EstadoUsuario): EstadoUsuario {
  const atuais = e.ofertasOcultas ?? [];
  if (atuais.length === 0) return e;
  return { ...e, ofertasOcultas: [] };
}

/** Verifica se um ID de oferta está oculto. */
export function ofertaEstaOculta(
  e: Pick<EstadoUsuario, 'ofertasOcultas'>,
  ofertaId: string,
): boolean {
  return (e.ofertasOcultas ?? []).includes(ofertaId);
}

/** Filtra ofertas removendo as que estão na lista de IDs ocultos. */
export function filtrarOfertasVisiveis<T extends { id: string }>(
  ofertas: T[],
  ofertasOcultas?: readonly string[],
): T[] {
  if (!ofertasOcultas || ofertasOcultas.length === 0) return ofertas;
  const ocultas = new Set(ofertasOcultas);
  return ofertas.filter((o) => !ocultas.has(o.id));
}
