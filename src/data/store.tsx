import { Box, Button, Typography } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { catalogoRepo, estadoRepo, estadoInicial, type Catalogo } from './repository';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { cidadeAtiva } from '../config/featureFlags';
import { useGeolocalizacao } from './geolocalizacao';
import { normalizarValidadeOferta, ofertaVisivelNoCatalogo } from './ofertasCatalogo';
import { mesclarMercado } from './lojaVerificacao';
import {
  ocultarOfertaNoEstado,
  restaurarOfertaNoEstado,
  restaurarTodasOfertasNoEstado,
} from './deslizarOferta';
import {
  aplicarReporteNoEstado,
  montarAtividadeReporte,
  reporteValido,
  type EntradaReporte,
} from './reporteOferta';
import type { Atividade, Colaborador, EstadoUsuario, Mercado, Oferta } from './types';
import { distanciaMercadoM } from './util';
import { c, fonts } from '../theme';
import { dadosQueryKeys } from './dadosQueryKeys';
import { enviarJoinhaApi } from './joinhasApi';
import { DadosAtualizacaoProvider, idsOfertasDoCatalogo } from './DadosAtualizacaoContext';
import { EsqueletoCatalogo } from '../components/EsqueletoTelas';

export interface AcaoToast {
  label: string;
  onClick: () => void;
}

interface Ctx {
  cat: Catalogo;
  e: EstadoUsuario;
  ofertas: Oferta[];                 // catálogo + contribuições do usuário
  colaboradores: Colaborador[];
  mercado: (id: string) => Mercado | undefined;
  oferta: (id: string) => Oferta | undefined;
  colaborador: (id?: string) => Colaborador | undefined;
  seguindoColaborador: (id: string) => boolean;
  seguidoresColaborador: (c: Colaborador) => number;
  toggleSeguirColaborador: (id: string) => boolean;
  confirmacoes: (o: Oferta) => number;
  set: (fn: (e: EstadoUsuario) => EstadoUsuario) => void;
  pontuar: (a: Omit<Atividade, 'id' | 'quando'>) => void;
  toggleJoinha: (o: Oferta) => boolean;
  registrarReporte: (o: Oferta, entrada: EntradaReporte) => boolean;
  ocultarOferta: (id: string) => void;
  restaurarOferta: (id: string) => void;
  restaurarTodasOfertas: () => void;
  toast: string | null;
  toastAcao: AcaoToast | null;
  avisar: (msg: string, acao?: AcaoToast) => void;
  fecharAviso: () => void;
  resetar: () => void;
}

const C = createContext<Ctx | null>(null);
export const useApp = () => { const v = useContext(C); if (!v) throw new Error('fora do AppProvider'); return v; };

let seq = Date.now();
const novoId = () => (seq++).toString(36);

function ErroCatalogo({ mensagem, tentando, onTentar }: { mensagem: string; tentando: boolean; onTentar: () => void }) {
  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, bgcolor: c.paper, px: 3, textAlign: 'center' }}>
      <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 24, color: c.navy }}>
        Não foi possível carregar as ofertas
      </Typography>
      <Typography sx={{ fontSize: 16, color: c.muted, maxWidth: 420 }}>{mensagem}</Typography>
      <Button size="compact" onClick={onTentar} disabled={tentando} sx={{ minHeight: 48, px: 3 }}>
        {tentando ? 'Tentando…' : 'Tentar de novo'}
      </Button>
    </Box>
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const catalogoQ = useQuery({
    queryKey: dadosQueryKeys.catalogo,
    queryFn: () => catalogoRepo.carregar(),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const cat = catalogoQ.data ?? null;
  const [e, setE] = useState<EstadoUsuario>(() => estadoRepo.carregar());
  const [toast, setToast] = useState<string | null>(null);
  const [toastAcao, setToastAcao] = useState<AcaoToast | null>(null);
  const flags = useFeatureFlags();
  const { coords } = useGeolocalizacao();

  const recarregarCatalogo = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: dadosQueryKeys.catalogo });
    void catalogoQ.refetch();
  }, [queryClient, catalogoQ]);

  useEffect(() => { estadoRepo.salvar(e); }, [e]);

  const set = useCallback((fn: (e: EstadoUsuario) => EstadoUsuario) => setE(fn), []);
  const avisar = useCallback((m: string, acao?: AcaoToast) => {
    setToast(m);
    setToastAcao(acao ?? null);
  }, []);
  const fecharAviso = useCallback(() => {
    setToast(null);
    setToastAcao(null);
  }, []);
  const ocultarOferta = useCallback((id: string) => {
    setE((s) => ocultarOfertaNoEstado(s, id));
  }, []);
  const restaurarOferta = useCallback((id: string) => {
    setE((s) => restaurarOfertaNoEstado(s, id));
  }, []);
  const restaurarTodasOfertas = useCallback(() => {
    setE((s) => restaurarTodasOfertasNoEstado(s));
  }, []);

  const pontuar = useCallback((a: Omit<Atividade, 'id' | 'quando'>) => {
    setE((s) => ({ ...s, pontos: s.pontos + (a.pendente ? 0 : a.pontos), atividades: [{ ...a, id: novoId(), quando: 'agora' }, ...s.atividades] }));
  }, []);

  // Parte derivada do catálogo: só muda quando o catálogo, as flags, a localização ou as lojas/contribuições
  // do usuário mudam. Antes era refeita a cada toast ou mudança de estado (lista, joinha, ocultar), recriando
  // milhares de objetos de oferta e invalidando todos os filtros e cards.
  const mercadosAdicionados = e.mercadosAdicionados;
  const mercadosPatch = e.mercadosPatch;
  const contribuicoes = e.contribuicoes;
  const base = useMemo(() => {
    if (!cat) return null;
    const ordenarMercados = (lista: Mercado[]) =>
      [...lista].sort(
        (a, b) => distanciaMercadoM(a, coords) - distanciaMercadoM(b, coords) || a.nome.localeCompare(b.nome, 'pt-BR'),
      );
    const patch = mercadosPatch ?? {};
    const mercados = ordenarMercados(
      [...(mercadosAdicionados ?? []), ...cat.mercados]
        .filter((m) => cidadeAtiva(flags, m.cidadeIbge))
        .map((m) => mesclarMercado(m, patch[m.id])),
    );
    const porIdMercado = new Map<string, Mercado>();
    for (const m of mercados) if (!porIdMercado.has(m.id)) porIdMercado.set(m.id, m);
    const ofertasCatalogo = cat.ofertas
      .filter((o) => porIdMercado.has(o.mercadoId))
      .map((o) => normalizarValidadeOferta(o, porIdMercado.get(o.mercadoId)))
      .filter((o) => ofertaVisivelNoCatalogo(o));
    const catAtual: Catalogo = { ...cat, mercados, ofertas: ofertasCatalogo };
    const contrib = contribuicoes.filter((o) => porIdMercado.has(o.mercadoId));
    const ofertas = [...contrib, ...ofertasCatalogo];
    const porIdOferta = new Map<string, Oferta>();
    for (const o of ofertas) if (!porIdOferta.has(o.id)) porIdOferta.set(o.id, o);
    const mercado = (id: string) => porIdMercado.get(id);
    const oferta = (id: string) => porIdOferta.get(id);
    return { catAtual, ofertas, mercado, oferta };
  }, [cat, flags, coords, mercadosAdicionados, mercadosPatch, contribuicoes]);

  const value = useMemo<Ctx | null>(() => {
    if (!cat || !base) return null;
    const { catAtual, ofertas, mercado, oferta } = base;
    const colaboradores = cat.colaboradores ?? [];
    const seguidosSet = new Set(e.colaboradoresSeguidos ?? []);
    const colaborador = (id?: string) => (id ? colaboradores.find((c) => c.id === id) : undefined);
    const seguindoColaborador = (id: string) => seguidosSet.has(id);
    const seguidoresColaborador = (col: Colaborador) => col.seguidores + (seguidosSet.has(col.id) ? 1 : 0);
    const toggleSeguirColaborador = (id: string) => {
      if (!flags.seguirColaboradores) return false;
      const col = colaborador(id);
      if (!col) return false;
      const jaSegue = seguidosSet.has(id);
      setE((s) => {
        const lista = s.colaboradoresSeguidos ?? [];
        const proxima = jaSegue ? lista.filter((x) => x !== id) : [...lista, id];
        return { ...s, colaboradoresSeguidos: proxima };
      });
      avisar(jaSegue ? `Você deixou de seguir ${col.nome}.` : `Agora você segue ${col.nome}.`);
      return !jaSegue;
    };
    const toggleJoinha = (o: Oferta) => {
      const tem = !!e.joinhas[o.id];
      const m = mercado(o.mercadoId);
      setE((s) => {
        const j = { ...s.joinhas };
        if (tem) {
          delete j[o.id];
          const idx = s.atividades.findIndex((a) => a.tipo === 'joinha' && a.titulo === `Joinha: ${o.nome}`);
          const atividades = idx >= 0 ? s.atividades.filter((_, i) => i !== idx) : s.atividades;
          return { ...s, joinhas: j, pontos: s.pontos - (idx >= 0 ? cat.pontos.joinha : 0), atividades };
        }
        j[o.id] = true;
        return { ...s, joinhas: j, pontos: s.pontos + cat.pontos.joinha, atividades: [{ id: novoId(), tipo: 'joinha', titulo: `Joinha: ${o.nome}`, detalhe: m?.nomeCurto ?? '', pontos: cat.pontos.joinha, quando: 'agora' }, ...s.atividades] };
      });
      void enviarJoinhaApi(o.id, !tem, coords ? { mercadoId: o.mercadoId, lat: coords.lat, lng: coords.lng } : { mercadoId: o.mercadoId }); // otimista: o estado local já mudou; a API soma para todos (ou fica para sincronizar depois)
      avisar(tem ? 'Joinha retirado.' : `Valeu! Você confirmou o preço e ganhou +${cat.pontos.joinha} pontos.`);
      return !tem;
    };
    const registrarReporte = (o: Oferta, entrada: EntradaReporte) => {
      if (!reporteValido(entrada)) return false;
      const m = mercado(o.mercadoId);
      const nomeMercado = m?.nomeCurto ?? 'a loja';
      setE((s) => aplicarReporteNoEstado(s, o.id, entrada));
      pontuar(montarAtividadeReporte(o, nomeMercado, cat.pontos.reporte, entrada));
      avisar(`Obrigado! Aviso registrado para ${nomeMercado}.`);
      return true;
    };
    return {
      cat: catAtual, e, ofertas, colaboradores, mercado, oferta, colaborador,
      seguindoColaborador, seguidoresColaborador, toggleSeguirColaborador,
      set, pontuar, toggleJoinha, registrarReporte,
      ocultarOferta, restaurarOferta, restaurarTodasOfertas,
      toast, toastAcao, avisar,
      confirmacoes: (o) => o.confirmacoes + (e.joinhas[o.id] ? 1 : 0),
      fecharAviso,
      resetar: () => { estadoRepo.limpar(); setE(estadoInicial()); },
    };
  }, [cat, base, e, toast, toastAcao, set, pontuar, avisar, fecharAviso, ocultarOferta, restaurarOferta, restaurarTodasOfertas, flags, coords]);

  const ofertasCat = value?.cat.ofertas;
  const idsCatalogo = useMemo(() => (ofertasCat ? idsOfertasDoCatalogo(ofertasCat) : new Set<string>()), [ofertasCat]);

  const erroCat = catalogoQ.isError
    ? 'Verifique sua conexão e tente novamente. Se o problema continuar, os dados podem estar sendo atualizados.'
    : null;

  if (erroCat && !cat) {
    return <ErroCatalogo mensagem={erroCat} tentando={catalogoQ.isFetching} onTentar={recarregarCatalogo} />;
  }
  if (!value) return <EsqueletoCatalogo />;

  return (
    <C.Provider value={value}>
      <DadosAtualizacaoProvider idsOfertasAtuais={idsCatalogo} avisar={avisar}>
        {children}
      </DadosAtualizacaoProvider>
    </C.Provider>
  );
}