import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiCatalogoAtiva } from './api';
import { atualizarDadosPublicos, checarMetaNovidades, marcarCatalogoSincronizado } from './atualizacaoDados';
import { buscarMetaDados } from './metaDados';
import { dadosQueryKeys } from './dadosQueryKeys';
import type { Oferta } from './types';

const INTERVALO_MS = 10 * 60 * 1000;

interface Ctx {
  atualizando: boolean;
  novasPendentes: boolean;
  atualizarManualmente: () => Promise<void>;
  dispensarNovasPendentes: () => void;
}

const DadosAtualizacaoC = createContext<Ctx | null>(null);

export function useDadosAtualizacao() {
  const v = useContext(DadosAtualizacaoC);
  if (!v) throw new Error('useDadosAtualizacao fora do DadosAtualizacaoProvider');
  return v;
}

export function DadosAtualizacaoProvider({
  children,
  idsOfertasAtuais,
  avisar,
}: {
  children: ReactNode;
  idsOfertasAtuais: Set<string>;
  avisar: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [atualizando, setAtualizando] = useState(false);
  const [novasPendentes, setNovasPendentes] = useState(false);
  const idsRef = useRef(idsOfertasAtuais);
  idsRef.current = idsOfertasAtuais;

  const verificarSilencioso = useCallback(async () => {
    if (apiCatalogoAtiva || document.visibilityState !== 'visible') return;
    const tem = await checarMetaNovidades();
    if (tem) setNovasPendentes(true);
  }, []);

  useEffect(() => {
    if (apiCatalogoAtiva) return;
    buscarMetaDados().then((m) => {
      if (m) {
        queryClient.setQueryData(dadosQueryKeys.meta, m);
        marcarCatalogoSincronizado(m.atualizadoEm);
      }
    });
  }, [queryClient]);

  useEffect(() => {
    if (apiCatalogoAtiva) return undefined;
    const onFocus = () => { verificarSilencioso(); };
    const onOnline = () => { verificarSilencioso(); };
    const onVis = () => {
      if (document.visibilityState === 'visible') verificarSilencioso();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVis);
    const t = window.setInterval(verificarSilencioso, INTERVALO_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(t);
    };
  }, [verificarSilencioso]);

  const executarAtualizacao = useCallback(async () => {
    if (atualizando) return;
    setAtualizando(true);
    try {
      const r = await atualizarDadosPublicos(queryClient, idsRef.current);
      avisar(r.mensagem);
      if (r.ok) setNovasPendentes(false);
    } finally {
      setAtualizando(false);
    }
  }, [atualizando, avisar, queryClient]);

  const dispensarNovasPendentes = useCallback(() => setNovasPendentes(false), []);

  const valor = useMemo(
    () => ({
      atualizando,
      novasPendentes,
      atualizarManualmente: executarAtualizacao,
      dispensarNovasPendentes,
    }),
    [atualizando, novasPendentes, executarAtualizacao, dispensarNovasPendentes],
  );

  return <DadosAtualizacaoC.Provider value={valor}>{children}</DadosAtualizacaoC.Provider>;
}

export function idsOfertasDoCatalogo(ofertas: Oferta[]): Set<string> {
  return new Set(ofertas.map((o) => o.id));
}