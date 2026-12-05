import { useApp } from './store';
import { rotuloBairroCabecalho } from './geocoding';
import { useGeolocalizacao } from './geolocalizacao';

const ESCOLHER = 'Escolher local';

/**
 * Rótulo do bairro no cabeçalho: GPS geocodificado tem prioridade sobre `e.bairro` salvo
 * (evita exibir bairro antigo/errado). Sem permissão de GPS e sem bairro manual, pede escolha.
 */
export function useRotuloBairroCabecalho(): { rotulo: string; temBairro: boolean } {
  const { bairroGeocodado, cidadeGeocodada, temLocalizacao, status } = useGeolocalizacao();
  const { e } = useApp();

  if (temLocalizacao && bairroGeocodado) {
    const r = rotuloBairroCabecalho(bairroGeocodado, cidadeGeocodada ?? '');
    return { rotulo: r, temBairro: !!r };
  }

  const manual = e.bairro.trim();
  if (manual && status !== 'negado') {
    return { rotulo: manual, temBairro: true };
  }

  if (status === 'negado' || status === 'indisponivel') {
    return { rotulo: ESCOLHER, temBairro: false };
  }

  if (manual) return { rotulo: manual, temBairro: true };
  return { rotulo: ESCOLHER, temBairro: false };
}