import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiAtiva } from './api';
import { chaveJoinha, carregarJoinha, contagemExibida, enviarJoinhaApi } from './joinhasApi';
import { useApp } from './store';

const sincronizando = new Set<string>();

/**
 * Número de confirmações de uma oferta: catálogo + joinhas de todos (API), com o seu voto local na hora.
 * Sem API, ou se ela falhar, é o comportamento antigo (catálogo + seu voto).
 */
export function useConfirmacoes(ofertaId: string | undefined, base: number): number {
  const { e } = useApp();
  const euVotei = ofertaId ? !!e.joinhas[ofertaId] : false;
  const q = useQuery({
    queryKey: chaveJoinha(ofertaId ?? ''),
    queryFn: () => carregarJoinha(ofertaId ?? ''),
    enabled: apiAtiva && !!ofertaId,
    staleTime: 60_000,
    retry: false,
  });
  const servidor = q.data;

  // Voto feito sem rede (ou antes desta função existir) e que o servidor ainda não conhece: reenvia.
  const divergente = servidor !== undefined && servidor.meu !== euVotei;
  useEffect(() => {
    if (!ofertaId || !divergente || sincronizando.has(ofertaId)) return;
    sincronizando.add(ofertaId);
    void enviarJoinhaApi(ofertaId, euVotei).finally(() => sincronizando.delete(ofertaId));
  }, [ofertaId, divergente, euVotei]);

  return contagemExibida(base, servidor, euVotei);
}
