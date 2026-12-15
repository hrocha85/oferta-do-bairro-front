/**
 * Máscara de telefone brasileiro (fixo e celular).
 * Exibição: (13) 9999-9999 (10 dígitos) ou (13) 99999-9999 (11 dígitos).
 * Armazenamento/envio: somente os dígitos com DDD (10 ou 11).
 */

const soDigitos = (v: string) => v.replace(/\D/g, '');

/** DDDs válidos no Brasil. */
const DDDS_VALIDOS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48,
  49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

/**
 * Extrai os dígitos nacionais (DDD + número) de um texto digitado, colado ou salvo.
 * Remove +55 / 0055, o 0 de operadora (0 13 ...) e limita a 11 dígitos.
 */
export function digitosTelefone(valor: string | null | undefined): string {
  if (!valor) return '';
  let d = soDigitos(valor);
  if (!d) return '';
  const temMais = valor.includes('+');
  if (d.startsWith('0055') && d.length >= 14) d = d.slice(4);
  // +55 13 ... ou 55 13 ... (12 ou 13 dígitos começando com 55 = código do país)
  else if (d.startsWith('55') && (d.length === 12 || d.length === 13 || (temMais && d.length > 2))) d = d.slice(2);
  // 0 + DDD (013 3333-4444) ou 0 + operadora + DDD (021 13 ...)
  if (d.startsWith('0') && d.length >= 11) {
    const semZero = d.slice(1);
    if (semZero.startsWith('55') && (semZero.length === 12 || semZero.length === 13)) d = semZero.slice(2);
    else if (d.length === 13 || d.length === 14) d = d.slice(3);
    else d = semZero;
  }
  return d.slice(0, 11);
}

/** Formata progressivamente: "(", "(1", "(13", "(13) 9", "(13) 3333-4444", "(13) 99999-9999". */
export function formatarTelefone(valor: string | null | undefined): string {
  return formatarDigitos(digitosTelefone(valor));
}

/** Formata dígitos já nacionais (sem remover prefixos). */
export function formatarDigitos(d: string): string {
  if (!d) return '';
  if (d.length < 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (!resto) return `(${ddd}`;
  const corte = d.length > 10 ? 5 : 4;
  if (resto.length <= corte) return `(${ddd}) ${resto}`;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** Posição logo depois do n-ésimo dígito do texto formatado. */
export function posicaoAposDigito(formatado: string, n: number, pularMascaraDepois = false): number {
  if (n <= 0) return 0;
  let pos = -1;
  let vistos = 0;
  for (let i = 0; i < formatado.length; i++) {
    if (/\d/.test(formatado[i])) {
      vistos++;
      if (vistos === n) {
        pos = i + 1;
        break;
      }
    }
  }
  if (pos < 0) return formatado.length;
  // Numa exclusão, o cursor fica logo antes do próximo dígito (pula ")", espaço e "-").
  if (pularMascaraDepois) while (pos < formatado.length && !/\d/.test(formatado[pos])) pos++;
  return pos;
}

export type EdicaoTelefone = {
  /** Valor que estava no campo antes da edição (formatado). */
  anterior: string;
  /** Valor que o navegador colocou no campo depois da edição. */
  novo: string;
  /** Posição do cursor em `novo`. */
  cursor: number;
  /** inputType do evento (ex.: deleteContentBackward), quando disponível. */
  inputType?: string;
};

/**
 * Aplica a máscara a uma edição e calcula onde o cursor deve ficar.
 * Se o usuário apagar só um caractere da máscara (")", espaço, "-"), apaga o dígito vizinho.
 */
export function aplicarEdicaoTelefone({ anterior, novo, cursor, inputType }: EdicaoTelefone): {
  valor: string;
  cursor: number;
  digitos: string;
} {
  const digitosAntes = soDigitos(anterior);
  const brutosNovo = soDigitos(novo);
  let alvo = Math.min(soDigitos(novo.slice(0, cursor)).length, brutosNovo.length);

  // Apagou só caractere(s) da máscara: apaga o dígito vizinho.
  if (brutosNovo === digitosAntes && novo.length < anterior.length && digitosAntes.length > 0) {
    let i = 0;
    while (i < novo.length && anterior[i] === novo[i]) i++;
    const apagados = anterior.length - novo.length;
    const digitosAteI = soDigitos(anterior.slice(0, i)).length;
    if (inputType === 'deleteContentForward') {
      // primeiro dígito depois do trecho apagado
      const idx = soDigitos(anterior.slice(0, i + apagados)).length;
      const d = digitosAntes.slice(0, idx) + digitosAntes.slice(idx + 1);
      const valor = formatarDigitos(d);
      return { valor, cursor: posicaoAposDigito(valor, idx, true), digitos: d };
    }
    // backspace (ou corte): último dígito antes do trecho apagado
    const idx = Math.max(0, digitosAteI - 1);
    const d = digitosAntes.slice(0, idx) + digitosAntes.slice(idx + 1);
    const valor = formatarDigitos(d);
    return { valor, cursor: posicaoAposDigito(valor, idx, true), digitos: d };
  }

  // Colou/digitou com código do país ou prefixo: tira o prefixo e ajusta o cursor.
  let d = brutosNovo;
  const nacional = digitosTelefone(novo);
  if (brutosNovo.length > nacional.length && nacional.length >= 10 && prefixoRemovido(brutosNovo, nacional)) {
    const prefixo = brutosNovo.length - nacional.length;
    alvo = Math.max(0, alvo - prefixo);
    d = nacional;
  } else if (brutosNovo.length > 11) {
    d = brutosNovo.slice(0, 11);
  }
  alvo = Math.min(alvo, d.length);
  const valor = formatarDigitos(d);
  const exclusao = novo.length < anterior.length || (inputType ?? '').startsWith("delete");
  return { valor, cursor: posicaoAposDigito(valor, alvo, exclusao), digitos: d };
}

function prefixoRemovido(brutos: string, nacional: string): boolean {
  return brutos.endsWith(nacional);
}

export function telefoneValido(valor: string | null | undefined): boolean {
  const d = digitosTelefone(valor);
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS_VALIDOS.has(Number(d.slice(0, 2)))) return false;
  if (d.length === 11 && d[2] !== '9') return false; // celular começa com 9
  if (d.length === 10 && !/[2-5]/.test(d[2])) return false; // fixo começa com 2 a 5
  return true;
}

export const ERRO_TELEFONE = 'Digite um telefone ou WhatsApp com DDD, como (13) 99999-9999.';

/** Mensagem de erro amigável, ou '' se estiver válido (ou vazio e opcional). */
export function erroTelefone(valor: string | null | undefined, obrigatorio = true): string {
  const d = digitosTelefone(valor);
  if (!d) return obrigatorio ? 'Informe seu telefone ou WhatsApp com DDD.' : '';
  if (d.length < 10) return 'O número parece incompleto. ' + ERRO_TELEFONE;
  if (!telefoneValido(d)) return ERRO_TELEFONE;
  return '';
}

/** Valor para salvar/enviar: só dígitos (DDD + número). */
export function telefoneParaSalvar(valor: string | null | undefined): string {
  return digitosTelefone(valor);
}
