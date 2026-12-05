import type { Atividade, EstadoUsuario, MotivoReporte, Oferta, ReporteOferta } from './types';

export const LIMITE_TEXTO_REPORTE = 280;

export interface EntradaReporte {
  motivo: MotivoReporte;
  precoVisto?: string;
  texto?: string;
}

export function normalizarTextoReporte(texto?: string): string {
  return (texto ?? '').trim().slice(0, LIMITE_TEXTO_REPORTE);
}

export function reporteValido(entrada: EntradaReporte): boolean {
  if (entrada.motivo === 'outro') {
    return normalizarTextoReporte(entrada.texto).length > 0;
  }
  return true;
}

export function montarRegistroReporte(entrada: EntradaReporte): ReporteOferta {
  if (entrada.motivo === 'outro') {
    return { motivo: 'outro', texto: normalizarTextoReporte(entrada.texto) };
  }
  if (entrada.motivo === 'divergente') {
    const preco = (entrada.precoVisto ?? '').trim();
    return preco ? { motivo: 'divergente', precoVisto: preco } : { motivo: 'divergente' };
  }
  return { motivo: 'acabou' };
}

export function montarAtividadeReporte(
  oferta: Pick<Oferta, 'nome'>,
  mercadoNomeCurto: string,
  pontos: number,
  entrada: EntradaReporte,
): Omit<Atividade, 'id' | 'quando'> {
  const tituloPrefixo =
    entrada.motivo === 'acabou'
      ? 'Avisou que acabou'
      : entrada.motivo === 'divergente'
        ? 'Preço divergente'
        : 'Outro erro';

  const partesDetalhe = [mercadoNomeCurto];
  if (entrada.motivo === 'divergente') {
    const preco = (entrada.precoVisto ?? '').trim();
    if (preco) partesDetalhe.push(`viu ${preco}`);
  } else if (entrada.motivo === 'outro') {
    const texto = normalizarTextoReporte(entrada.texto);
    if (texto) partesDetalhe.push(texto);
  }
  partesDetalhe.push('aguardando confirmação');

  return {
    tipo: 'reporte',
    titulo: `${tituloPrefixo}: ${oferta.nome}`,
    detalhe: partesDetalhe.join(' · '),
    pontos,
    pendente: true,
  };
}

export function aplicarReporteNoEstado(
  estado: EstadoUsuario,
  ofertaId: string,
  entrada: EntradaReporte,
): EstadoUsuario {
  const registro = montarRegistroReporte(entrada);
  return {
    ...estado,
    reportes: {
      ...estado.reportes,
      [ofertaId]: registro,
    },
  };
}
