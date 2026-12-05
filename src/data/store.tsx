import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { catalogoRepo, estadoRepo, estadoInicial, type Catalogo } from './repository';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { cidadeAtiva } from '../config/featureFlags';
import type { Atividade, Colaborador, EstadoUsuario, Mercado, Oferta } from './types';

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
  toast: string | null;
  avisar: (msg: string) => void;
  fecharAviso: () => void;
  resetar: () => void;
}

const C = createContext<Ctx | null>(null);
export const useApp = () => { const v = useContext(C); if (!v) throw new Error('fora do AppProvider'); return v; };

let seq = Date.now();
const novoId = () => (seq++).toString(36);

export function AppProvider({ children }: { children: ReactNode }) {
  const [cat, setCat] = useState<Catalogo | null>(null);
  const [e, setE] = useState<EstadoUsuario>(() => estadoRepo.carregar());
  const [toast, setToast] = useState<string | null>(null);
  const flags = useFeatureFlags();

  useEffect(() => { catalogoRepo.carregar().then(setCat); }, []);
  useEffect(() => { estadoRepo.salvar(e); }, [e]);

  const set = useCallback((fn: (e: EstadoUsuario) => EstadoUsuario) => setE(fn), []);
  const avisar = useCallback((m: string) => setToast(m), []);

  const pontuar = useCallback((a: Omit<Atividade, 'id' | 'quando'>) => {
    setE((s) => ({ ...s, pontos: s.pontos + (a.pendente ? 0 : a.pontos), atividades: [{ ...a, id: novoId(), quando: 'agora' }, ...s.atividades] }));
  }, []);

  const value = useMemo<Ctx | null>(() => {
    if (!cat) return null;
    // Só lojas/ofertas de cidades habilitadas nas feature flags
    const mercados = [...(e.mercadosAdicionados ?? []), ...cat.mercados].filter((m) => cidadeAtiva(flags, m.cidadeIbge));
    const idsOk = new Set(mercados.map((m) => m.id));
    const catAtual: Catalogo = { ...cat, mercados, ofertas: cat.ofertas.filter((o) => idsOk.has(o.mercadoId)) };
    const ofertas = [...e.contribuicoes, ...cat.ofertas].filter((o) => idsOk.has(o.mercadoId));
    const colaboradores = cat.colaboradores ?? [];
    const seguidosSet = new Set(e.colaboradoresSeguidos ?? []);
    const mercado = (id: string) => mercados.find((m) => m.id === id);
    const oferta = (id: string) => ofertas.find((o) => o.id === id);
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
      setToast(jaSegue ? `Você deixou de seguir ${col.nome}.` : `Agora você segue ${col.nome}.`);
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
      setToast(tem ? 'Joinha retirado.' : `Valeu! Você confirmou o preço e ganhou +${cat.pontos.joinha} pontos.`);
      return !tem;
    };
    return {
      cat: catAtual, e, ofertas, colaboradores, mercado, oferta, colaborador,
      seguindoColaborador, seguidoresColaborador, toggleSeguirColaborador,
      set, pontuar, toggleJoinha, toast, avisar,
      confirmacoes: (o) => o.confirmacoes + (e.joinhas[o.id] ? 1 : 0),
      fecharAviso: () => setToast(null),
      resetar: () => { estadoRepo.limpar(); setE(estadoInicial()); },
    };
  }, [cat, e, toast, set, pontuar, avisar, flags]);

  if (!value) return null;
  return <C.Provider value={value}>{children}</C.Provider>;
}
