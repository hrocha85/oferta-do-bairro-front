import { useCallback } from 'react';
import { tentarExibirConviteCompartilhar } from '../components/ConviteCompartilhar';
import { usePermissions } from '../config/useFeatureFlag';
import { adicionarOfertaNaLista, ofertaNaLista } from '../data/listaOferta';
import { useApp } from '../data/store';
import type { Oferta } from '../data/types';
import { useListaAnimacao } from './ListaAnimacaoContext';

export interface ResultadoAdicaoLista {
  permitido: boolean;
  adicionou: boolean;
}

/**
 * Reutiliza a lógica existente de permissão, adição à lista e animação de voo
 * (`animarCardParaLista` via `celebrarAdicaoLista`) sem remover se já estiver na lista.
 */
export function useAdicionarOfertaLista() {
  const { e, set, avisar } = useApp();
  const { guard } = usePermissions();
  const { celebrarAdicaoLista } = useListaAnimacao();

  return useCallback(
    (o: Oferta, cardOrigem?: HTMLElement | null): ResultadoAdicaoLista => {
      let resultado: ResultadoAdicaoLista = { permitido: false, adicionou: false };
      guard(
        'salvarLista',
        () => {
          const jaEstava = ofertaNaLista(e.lista, o);
          if (!jaEstava) {
            set((s) => ({ ...s, lista: adicionarOfertaNaLista(s.lista, o) }));
            celebrarAdicaoLista({
              nomeProduto: o.nome,
              cardOrigem: cardOrigem ?? null,
              aoAdicionar: tentarExibirConviteCompartilhar,
            });
            avisar('Adicionado à lista');
            resultado = { permitido: true, adicionou: true };
          } else {
            avisar('Já está na sua lista');
            resultado = { permitido: true, adicionou: false };
          }
        },
        'Entre para salvar sua lista.',
      );
      return resultado;
    },
    [e.lista, set, guard, celebrarAdicaoLista, avisar],
  );
}
