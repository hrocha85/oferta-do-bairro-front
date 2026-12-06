import { describe, expect, it } from 'vitest';
import { dataCurta, dataHora, dataIsoValida, parsePreco, resumirDados, rotuloTipoSolicitacao, tamanhoArquivo } from './formatar';

describe('formatar', () => {
  it('parsePreco aceita vírgula, ponto e R$', () => {
    expect(parsePreco('12,90')).toBe(12.9);
    expect(parsePreco('R$ 1.234,50')).toBe(1234.5);
    expect(parsePreco('7.5')).toBe(7.5);
    expect(parsePreco('')).toBeNull();
    expect(parsePreco('abc')).toBeNull();
    expect(parsePreco('0')).toBeNull();
    expect(parsePreco('-3')).toBeNull();
    expect(parsePreco('9999999')).toBeNull();
  });

  it('valida data ISO', () => {
    expect(dataIsoValida('2026-12-31')).toBe(true);
    expect(dataIsoValida('31/12/2026')).toBe(false);
    expect(dataIsoValida('2026-13-40')).toBe(false);
  });

  it('formata datas em Brasília', () => {
    expect(dataCurta('2026-12-06')).toBe('06/12/2026');
    expect(dataCurta(null)).toBe('—');
    expect(dataHora('2026-12-06T01:32:54.985Z')).toContain('05/12/26');
    expect(dataHora('lixo')).toBe('—');
  });

  it('tamanho de arquivo e rótulos', () => {
    expect(tamanhoArquivo(512)).toBe('512 B');
    expect(tamanhoArquivo(2048)).toBe('2 KB');
    expect(tamanhoArquivo(3 * 1024 * 1024)).toBe('3.0 MB');
    expect(rotuloTipoSolicitacao('sou-lojista')).toBe('Sou lojista');
    expect(rotuloTipoSolicitacao('novo-tipo')).toBe('novo-tipo');
  });

  it('resumirDados esconde imagens e objetos', () => {
    expect(resumirDados({ nome: 'Loja', logoUrl: 'data:image/png;base64,AAA', obj: { a: 1 }, vazio: '', n: 3 })).toEqual([['nome', 'Loja'], ['n', '3']]);
  });
});
