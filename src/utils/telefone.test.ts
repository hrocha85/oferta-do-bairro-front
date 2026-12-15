import { describe, expect, it } from 'vitest';
import {
  aplicarEdicaoTelefone,
  digitosTelefone,
  erroTelefone,
  formatarTelefone,
  telefoneParaSalvar,
  telefoneValido,
} from './telefone';

/** Simula digitar no fim do campo, tecla a tecla. */
function digitar(texto: string, inicial = ''): string {
  let v = inicial;
  for (const ch of texto) {
    v = aplicarEdicaoTelefone({ anterior: v, novo: v + ch, cursor: v.length + 1, inputType: 'insertText' }).valor;
  }
  return v;
}

/** Simula backspace no fim do campo. */
function apagarFim(v: string): { valor: string; cursor: number } {
  const novo = v.slice(0, -1);
  return aplicarEdicaoTelefone({ anterior: v, novo, cursor: novo.length, inputType: 'deleteContentBackward' });
}

describe('formatarTelefone', () => {
  it('formata fixo com 10 dígitos', () => {
    expect(formatarTelefone('1333334444')).toBe('(13) 3333-4444');
  });
  it('formata celular com 11 dígitos', () => {
    expect(formatarTelefone('13999998888')).toBe('(13) 99999-8888');
  });
  it('formata parcialmente enquanto digita', () => {
    expect(formatarTelefone('1')).toBe('(1');
    expect(formatarTelefone('13')).toBe('(13');
    expect(formatarTelefone('139')).toBe('(13) 9');
    expect(formatarTelefone('1399999')).toBe('(13) 9999-9');
  });
  it('mostra formatado um valor salvo só com dígitos ou já formatado', () => {
    expect(formatarTelefone('1333334444')).toBe('(13) 3333-4444');
    expect(formatarTelefone('(13) 99999-8888')).toBe('(13) 99999-8888');
    expect(formatarTelefone('+55 13 3333-4444')).toBe('(13) 3333-4444');
    expect(formatarTelefone('')).toBe('');
    expect(formatarTelefone(undefined)).toBe('');
  });
});

describe('digitosTelefone', () => {
  it('aceita colar com +55 e caracteres soltos', () => {
    expect(digitosTelefone('+55 13 99999-8888')).toBe('13999998888');
    expect(digitosTelefone('+55 (13) 3333-4444')).toBe('1333334444');
    expect(digitosTelefone('5513999998888')).toBe('13999998888');
    expect(digitosTelefone('0055 13 99999 8888')).toBe('13999998888');
    expect(digitosTelefone('tel: 13.99999.8888')).toBe('13999998888');
  });
  it('remove o 0 de operadora', () => {
    expect(digitosTelefone('013 3333 4444')).toBe('1333334444');
    expect(digitosTelefone('021 13 99999-8888')).toBe('13999998888');
  });
  it('mantém DDD 55 quando o número tem 10 ou 11 dígitos', () => {
    expect(digitosTelefone('55999998888')).toBe('55999998888');
    expect(digitosTelefone('(55) 3333-4444')).toBe('5533334444');
  });
  it('limita a 11 dígitos', () => {
    expect(digitosTelefone('139999988887777')).toBe('13999998888');
  });
  it('telefoneParaSalvar devolve só dígitos', () => {
    expect(telefoneParaSalvar('(13) 99999-8888')).toBe('13999998888');
    expect(telefoneParaSalvar('')).toBe('');
  });
});

describe('digitação e cursor', () => {
  it('digita celular completo', () => {
    expect(digitar('13999998888')).toBe('(13) 99999-8888');
  });
  it('digita fixo completo', () => {
    expect(digitar('1333334444')).toBe('(13) 3333-4444');
  });
  it('deixa o cursor depois do dígito digitado', () => {
    let v = '';
    const cursores: number[] = [];
    for (const ch of '1399999') {
      const r = aplicarEdicaoTelefone({ anterior: v, novo: v + ch, cursor: v.length + 1, inputType: 'insertText' });
      v = r.valor;
      cursores.push(r.cursor);
    }
    expect(v).toBe('(13) 9999-9');
    expect(cursores).toEqual([2, 3, 6, 7, 8, 9, 11]);
  });
  it('insere dígito no meio sem mandar o cursor para o fim', () => {
    const r = aplicarEdicaoTelefone({
      anterior: '(13) 9999-9888',
      novo: '(13) 79999-9888',
      cursor: 6,
      inputType: 'insertText',
    });
    expect(r.valor).toBe('(13) 79999-9888');
    expect(r.cursor).toBe(6);
  });
  it('ignora letras digitadas', () => {
    const r = aplicarEdicaoTelefone({ anterior: '(13) 9', novo: '(13) 9a', cursor: 7, inputType: 'insertText' });
    expect(r.valor).toBe('(13) 9');
    expect(r.cursor).toBe(6);
  });
  it('colar com +55 no campo vazio', () => {
    const novo = '+55 (13) 99999-8888';
    const r = aplicarEdicaoTelefone({ anterior: '', novo, cursor: novo.length, inputType: 'insertFromPaste' });
    expect(r.valor).toBe('(13) 99999-8888');
    expect(r.cursor).toBe(r.valor.length);
    expect(r.digitos).toBe('13999998888');
  });
});

describe('apagar', () => {
  it('apaga dígito a dígito até esvaziar, inclusive os caracteres da máscara', () => {
    let v = '(13) 99999-8888';
    const passos: string[] = [];
    while (v) {
      v = apagarFim(v).valor;
      passos.push(v);
    }
    expect(passos).toEqual([
      '(13) 9999-9888',
      '(13) 9999-988',
      '(13) 9999-98',
      '(13) 9999-9',
      '(13) 9999',
      '(13) 999',
      '(13) 99',
      '(13) 9',
      '(13',
      '(1',
      '',
    ]);
  });
  it('backspace logo depois do ")" apaga o último dígito do DDD', () => {
    const r = aplicarEdicaoTelefone({
      anterior: '(13) 9999-9888',
      novo: '(13 9999-9888',
      cursor: 3,
      inputType: 'deleteContentBackward',
    });
    expect(r.valor).toBe('(19) 9999-888');
    expect(r.cursor).toBe(2);
  });
  it('backspace logo depois do espaço apaga o último dígito do DDD', () => {
    const r = aplicarEdicaoTelefone({
      anterior: '(13) 9999-9888',
      novo: '(13)9999-9888',
      cursor: 4,
      inputType: 'deleteContentBackward',
    });
    expect(r.digitos).toBe('199999888');
  });
  it('delete sobre o hífen apaga o dígito seguinte', () => {
    const r = aplicarEdicaoTelefone({
      anterior: '(13) 9999-9888',
      novo: '(13) 99999888',
      cursor: 9,
      inputType: 'deleteContentForward',
    });
    expect(r.valor).toBe('(13) 9999-888');
    expect(r.cursor).toBe(10);
  });
  it('apaga um dígito no meio e mantém o cursor no lugar', () => {
    const r = aplicarEdicaoTelefone({
      anterior: '(13) 9999-9888',
      novo: '(13) 999-9888',
      cursor: 8,
      inputType: 'deleteContentBackward',
    });
    expect(r.valor).toBe('(13) 9999-888');
    expect(r.cursor).toBe(8);
  });
  it('selecionar tudo e apagar limpa o campo', () => {
    const r = aplicarEdicaoTelefone({ anterior: '(13) 9999-9888', novo: '', cursor: 0, inputType: 'deleteContentBackward' });
    expect(r.valor).toBe('');
  });
});

describe('validação', () => {
  it('aceita fixo e celular válidos', () => {
    expect(telefoneValido('(13) 3333-4444')).toBe(true);
    expect(telefoneValido('(13) 99999-8888')).toBe(true);
    expect(telefoneValido('+55 11 98888-7777')).toBe(true);
  });
  it('recusa incompleto, DDD inexistente e celular sem 9', () => {
    expect(telefoneValido('(13) 9999-888')).toBe(false);
    expect(telefoneValido('(10) 99999-8888')).toBe(false);
    expect(telefoneValido('(13) 89999-8888')).toBe(false);
    expect(telefoneValido('(13) 1333-4444')).toBe(false);
  });
  it('mensagens amigáveis', () => {
    expect(erroTelefone('')).toBe('Informe seu telefone ou WhatsApp com DDD.');
    expect(erroTelefone('', false)).toBe('');
    expect(erroTelefone('(13) 9999')).toMatch(/incompleto/);
    expect(erroTelefone('(10) 99999-8888')).toBe('Digite um telefone ou WhatsApp com DDD, como (13) 99999-9999.');
    expect(erroTelefone('(13) 99999-8888')).toBe('');
  });
});
