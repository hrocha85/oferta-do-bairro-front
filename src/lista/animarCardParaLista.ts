const DURACAO_TOTAL_MS = 680;
const DURACAO_LEVANTADA_MS = 120;

const SOMBRA_NORMAL =
  'inset 0 1px 0 rgba(255,255,255,.55), 0 6px 16px rgba(60,45,10,.18), 0 2px 4px rgba(60,45,10,.12)';
const SOMBRA_LEVANTADA =
  'inset 0 1px 0 rgba(255,255,255,.6), 0 14px 28px rgba(60,45,10,.28), 0 6px 10px rgba(60,45,10,.16)';

function anguloLeve(): number {
  return 2 + Math.random() * 2;
}

function prepararClone(card: HTMLElement, rect: DOMRect): HTMLElement {
  const clone = card.cloneNode(true) as HTMLElement;
  clone.classList.add('lista-fly-card-clone');
  clone.setAttribute('aria-hidden', 'true');
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));

  Object.assign(clone.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '1400',
    transformOrigin: 'center center',
    boxSizing: 'border-box',
    willChange: 'transform, opacity, box-shadow',
  });

  document.body.appendChild(clone);
  return clone;
}

/** Voa um clone visual do card até o ícone da aba Lista (WAAPI). */
export function animarCardParaLista(
  card: HTMLElement,
  alvo: HTMLElement,
  aoConcluir?: () => void,
): { duracaoMs: number; cancelar: () => void } {
  const rect = card.getBoundingClientRect();
  const alvoRect = alvo.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0 || alvoRect.width <= 0 || alvoRect.height <= 0) {
    return { duracaoMs: 0, cancelar: () => {} };
  }

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const tx = alvoRect.left + alvoRect.width / 2;
  const ty = alvoRect.top + alvoRect.height / 2;
  const dx = tx - cx;
  const dy = ty - cy;

  const arcoX = dx * 0.48;
  const arcoY = dy * 0.28 - Math.min(96, Math.max(48, rect.height * 0.35));
  const rot = anguloLeve();
  const offsetLevantada = DURACAO_LEVANTADA_MS / DURACAO_TOTAL_MS;

  const clone = prepararClone(card, rect);

  const anim = clone.animate(
    [
      {
        transform: 'translate(0px, 0px) scale(1) rotate(0deg)',
        opacity: 1,
        boxShadow: SOMBRA_NORMAL,
        offset: 0,
      },
      {
        transform: `translate(0px, 0px) scale(1.05) rotate(${rot}deg)`,
        opacity: 1,
        boxShadow: SOMBRA_LEVANTADA,
        offset: offsetLevantada,
      },
      {
        transform: `translate(${arcoX}px, ${arcoY}px) scale(0.42) rotate(${rot * 0.45}deg)`,
        opacity: 0.95,
        boxShadow: SOMBRA_LEVANTADA,
        offset: 0.58,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.15) rotate(0deg)`,
        opacity: 0,
        boxShadow: '0 0 0 transparent',
        offset: 1,
      },
    ],
    {
      duration: DURACAO_TOTAL_MS,
      easing: 'cubic-bezier(0.22, 0.85, 0.24, 1)',
      fill: 'forwards',
    },
  );

  const limpar = () => {
    anim.cancel();
    clone.remove();
  };

  anim.onfinish = () => {
    clone.remove();
    aoConcluir?.();
  };

  return { duracaoMs: DURACAO_TOTAL_MS, cancelar: limpar };
}