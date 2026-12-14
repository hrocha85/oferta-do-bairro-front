/** Lógica pura do painel arrastável do mapa (testada em painelArrastar.test.ts). */

/** Distância mínima (px) para o gesto virar arraste e deixar de ser toque. */
export const LIMIAR_ARRASTE_PX = 8;
/** Velocidade (px/ms) a partir da qual um "puxão" decide o estado sozinho. */
export const VELOCIDADE_PUXAO = 0.35;

/**
 * Decide se o painel termina aberto ou recolhido ao soltar o dedo/mouse.
 * @param deslocamento quanto o painel está abaixo da posição aberta (0 = aberto, maximo = recolhido)
 * @param maximo deslocamento do painel recolhido
 * @param velocidade px/ms, positiva = para baixo
 */
export function decidirAberto({ deslocamento, maximo, velocidade }: { deslocamento: number; maximo: number; velocidade: number }): boolean {
  if (maximo <= 0) return true;
  if (Math.abs(velocidade) >= VELOCIDADE_PUXAO) return velocidade < 0;
  return deslocamento < maximo / 2;
}

/** O gesto é um arraste vertical (e não um toque nem uma rolagem horizontal)? */
export function ehArrasteVertical(dx: number, dy: number): boolean {
  return Math.abs(dy) > LIMIAR_ARRASTE_PX && Math.abs(dy) > Math.abs(dx);
}

export const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
