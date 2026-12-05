import { describe, expect, it } from 'vitest';
import { estadoInicial } from './repository';
import {
  LIMITE_TEXTO_REPORTE,
  aplicarReporteNoEstado,
  montarAtividadeReporte,
  montarRegistroReporte,
  normalizarTextoReporte,
  reporteValido,
} from './reporteOferta';

describe('reporteOferta', () => {
  it('valida que motivo outro exige texto não vazio', () => {
    expect(reporteValido({ motivo: 'acabou' })).toBe(true);
    expect(reporteValido({ motivo: 'divergente' })).toBe(true);
    expect(reporteValido({ motivo: 'outro', texto: '' })).toBe(false);
    expect(reporteValido({ motivo: 'outro', texto: '   ' })).toBe(false);
    expect(reporteValido({ motivo: 'outro', texto: 'Foto não corresponde ao produto' })).toBe(true);
  });

  it('limita o texto do motivo outro a 280 caracteres e remove espaços extras', () => {
    const longo = `  ${'a'.repeat(320)}  `;
    const normalizado = normalizarTextoReporte(longo);
    expect(normalizado.length).toBe(LIMITE_TEXTO_REPORTE);
    expect(montarRegistroReporte({ motivo: 'outro', texto: longo })).toEqual({
      motivo: 'outro',
      texto: 'a'.repeat(LIMITE_TEXTO_REPORTE),
    });
  });

  it('registra o novo motivo outro com o texto no estado da store', () => {
    const inicial = estadoInicial();
    const atualizado = aplicarReporteNoEstado(inicial, 'oferta-1', {
      motivo: 'outro',
      texto: 'Nome da loja está errado no card',
    });
    expect(atualizado.reportes['oferta-1']).toEqual({
      motivo: 'outro',
      texto: 'Nome da loja está errado no card',
    });
    expect(inicial.reportes['oferta-1']).toBeUndefined();
  });

  it('monta atividade pendente com pontos de reporte para acabou, divergente e outro', () => {
    const oferta = { nome: 'Arroz 5kg' };

    expect(montarAtividadeReporte(oferta, 'Boa Vizinhança', 3, { motivo: 'acabou' })).toEqual({
      tipo: 'reporte',
      titulo: 'Avisou que acabou: Arroz 5kg',
      detalhe: 'Boa Vizinhança · aguardando confirmação',
      pontos: 3,
      pendente: true,
    });

    expect(
      montarAtividadeReporte(oferta, 'Boa Vizinhança', 3, {
        motivo: 'divergente',
        precoVisto: '24,90',
      }),
    ).toEqual({
      tipo: 'reporte',
      titulo: 'Preço divergente: Arroz 5kg',
      detalhe: 'Boa Vizinhança · viu 24,90 · aguardando confirmação',
      pontos: 3,
      pendente: true,
    });

    expect(
      montarAtividadeReporte(oferta, 'Boa Vizinhança', 3, {
        motivo: 'outro',
        texto: 'Foto mostra feijão em vez de arroz',
      }),
    ).toEqual({
      tipo: 'reporte',
      titulo: 'Outro erro: Arroz 5kg',
      detalhe: 'Boa Vizinhança · Foto mostra feijão em vez de arroz · aguardando confirmação',
      pontos: 3,
      pendente: true,
    });
  });
});
