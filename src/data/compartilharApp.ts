import { APP_PUBLIC_URL } from '../config/appUrl';

const CHAVE = 'oferta-do-bairro:compartilhar:v1';
const CHAVE_SESSAO = 'oferta-do-bairro:sessao-registrada';
const CHAVE_SESSOES = 'oferta-do-bairro:sessoes-total';
const CHAVE_ITENS = 'oferta-do-bairro:lista-itens-adicionados';

const MS_3_DIAS = 3 * 24 * 60 * 60 * 1000;
const MS_14_DIAS = 14 * 24 * 60 * 60 * 1000;

export const TITULO_CONVITE = 'Continue usando o aplicativo';
export const TEXTO_CONVITE =
  'Compartilhe com seus amigos para continuar usando. Ofertas reais dos mercados de Santos e São Vicente.';

/** Texto enviado no WhatsApp / Web Share. */
export const MENSAGEM_COMPARTILHAR_APP =
  `Estou usando o Oferta do Bairro para comparar promoções dos mercados de Santos e São Vicente. Baixe ou acesse: ${APP_PUBLIC_URL}`;

interface EstadoCompartilhar {
  ultimoDispensarEm?: number;
  compartilhouEm?: number;
}

function lerEstado(): EstadoCompartilhar {
  try {
    const raw = localStorage.getItem(CHAVE);
    if (raw) return JSON.parse(raw) as EstadoCompartilhar;
  } catch {
    /* ignorar */
  }
  return {};
}

function salvarEstado(parcial: Partial<EstadoCompartilhar>) {
  const atual = { ...lerEstado(), ...parcial };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atual));
  } catch {
    /* cota */
  }
}

function lerContador(chave: string): number {
  const n = Number.parseInt(localStorage.getItem(chave) ?? '', 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function incrementar(chave: string): number {
  const prox = lerContador(chave) + 1;
  try {
    localStorage.setItem(chave, String(prox));
  } catch {
    /* cota */
  }
  return prox;
}

/** Uma vez por sessão do navegador; retorna o total de sessões registradas. */
export function registrarSessaoApp(): number {
  try {
    if (sessionStorage.getItem(CHAVE_SESSAO) === '1') {
      return lerContador(CHAVE_SESSOES);
    }
    sessionStorage.setItem(CHAVE_SESSAO, '1');
  } catch {
    /* sessionStorage indisponível */
  }
  return incrementar(CHAVE_SESSOES);
}

export function registrarItemAdicionadoNaLista(): number {
  return incrementar(CHAVE_ITENS);
}

export function contadoresEngajamento(): { sessoes: number; itensAdicionados: number } {
  return {
    sessoes: lerContador(CHAVE_SESSOES),
    itensAdicionados: lerContador(CHAVE_ITENS),
  };
}

/** Exibir convite somente se passou o limiar e respeita intervalos (nunca bloqueia o app). */
export function elegivelParaConviteCompartilhar(agora = Date.now()): boolean {
  const st = lerEstado();
  if (st.compartilhouEm && agora - st.compartilhouEm < MS_14_DIAS) return false;
  if (st.ultimoDispensarEm && agora - st.ultimoDispensarEm < MS_3_DIAS) return false;

  const { sessoes, itensAdicionados } = contadoresEngajamento();
  return sessoes >= 3 || itensAdicionados >= 3;
}

export function registrarDispensaConvite(agora = Date.now()) {
  salvarEstado({ ultimoDispensarEm: agora });
}

export function registrarCompartilhamentoApp(agora = Date.now()) {
  salvarEstado({ compartilhouEm: agora, ultimoDispensarEm: agora });
}

export async function executarCompartilhamentoApp(): Promise<'shared' | 'whatsapp' | 'cancelado'> {
  const text = MENSAGEM_COMPARTILHAR_APP;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'Oferta do Bairro',
        text,
        url: APP_PUBLIC_URL,
      });
      registrarCompartilhamentoApp();
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelado';
    }
  }
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  registrarCompartilhamentoApp();
  return 'whatsapp';
}