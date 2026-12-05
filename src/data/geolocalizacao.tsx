import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { capturarGps } from './geocoding';
import type { Coords, Mercado } from './types';
import { distanciaMercadoM, haversineM } from './util';

export type StatusGeo = 'ocioso' | 'buscando' | 'permitido' | 'negado' | 'indisponivel' | 'erro';

interface GeoSalva {
  lat: number;
  lng: number;
  atualizadaEm: number;
}

export interface GeolocalizacaoCtx {
  coords: Coords | null;
  temLocalizacao: boolean;
  status: StatusGeo;
  erro: string | null;
  atualizadaEm: number | null;
  solicitar: () => void;
  /** Define coordenadas a partir de autocomplete ou GPS processado (só no aparelho). */
  definirPosicao: (coords: Coords) => void;
  /** Captura GPS com alta precisão e timeouts de segurança. */
  capturarPosicao: () => Promise<Coords>;
  /** Distância Haversine em metros até o mercado quando há localização e coordenadas da loja. */
  distanciaPara: (m: Mercado | undefined) => number | null;
  /** Distância efetiva em metros: Haversine quando há localização, senão distanciaM da loja. */
  distanciaEfetiva: (m: Mercado | undefined) => number;
}

const CHAVE_GEO = 'oferta-do-bairro:geo:v1';

function carregarGeoSalva(): GeoSalva | null {
  try {
    const raw = localStorage.getItem(CHAVE_GEO);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GeoSalva>;
    if (
      typeof parsed.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lng)
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        atualizadaEm: typeof parsed.atualizadaEm === 'number' ? parsed.atualizadaEm : Date.now(),
      };
    }
  } catch {
    // localStorage indisponível ou corrompido
  }
  return null;
}

function salvarGeo(g: GeoSalva) {
  try {
    localStorage.setItem(CHAVE_GEO, JSON.stringify(g));
  } catch {
    // cota cheia ou modo privado
  }
}

function limparGeoSalva() {
  try {
    localStorage.removeItem(CHAVE_GEO);
  } catch {
    // ignora
  }
}

const GeoContext = createContext<GeolocalizacaoCtx | null>(null);

export function GeolocalizacaoProvider({ children }: { children: ReactNode }) {
  const inicial = useMemo(() => carregarGeoSalva(), []);
  const [coords, setCoords] = useState<Coords | null>(() => (inicial ? { lat: inicial.lat, lng: inicial.lng } : null));
  const [atualizadaEm, setAtualizadaEm] = useState<number | null>(() => inicial?.atualizadaEm ?? null);
  const [status, setStatus] = useState<StatusGeo>(() => (inicial ? 'permitido' : 'ocioso'));
  const [erro, setErro] = useState<string | null>(null);
  const pediuAutomaticoRef = useRef(false);

  const solicitar = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('indisponivel');
      setErro('Geolocalização não disponível neste dispositivo.');
      return;
    }

    setStatus('buscando');
    setErro(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const agora = Date.now();
        const nova: Coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCoords(nova);
        setAtualizadaEm(agora);
        setStatus('permitido');
        setErro(null);
        salvarGeo({ ...nova, atualizadaEm: agora });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          limparGeoSalva();
          setCoords(null);
          setAtualizadaEm(null);
          setStatus('negado');
          setErro('Permissão de localização negada.');
          return;
        }
        // Em caso de timeout ou falha temporária, mantém a última posição salva se houver.
        setStatus('erro');
        setErro('Não foi possível obter sua localização agora.');
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }, []);

  const aplicarCoords = useCallback((nova: Coords) => {
    const agora = Date.now();
    setCoords(nova);
    setAtualizadaEm(agora);
    setStatus('permitido');
    setErro(null);
    salvarGeo({ ...nova, atualizadaEm: agora });
  }, []);

  const definirPosicao = useCallback((nova: Coords) => {
    aplicarCoords(nova);
  }, [aplicarCoords]);

  const capturarPosicao = useCallback(async (): Promise<Coords> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('indisponivel');
      setErro('Geolocalização não disponível neste dispositivo.');
      throw new Error('indisponivel');
    }
    setStatus('buscando');
    setErro(null);
    try {
      const pos = await capturarGps({ timeoutMs: 15000, enableHighAccuracy: true });
      const nova: Coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      aplicarCoords(nova);
      return nova;
    } catch (err) {
      const denied =
        typeof err === 'object' && err !== null && 'code' in err && (err as GeolocationPositionError).code === 1;
      if (denied) {
        limparGeoSalva();
        setCoords(null);
        setAtualizadaEm(null);
        setStatus('negado');
        setErro('Permissão de localização negada.');
      } else {
        setStatus('erro');
        setErro('Não foi possível obter sua localização agora.');
      }
      throw err;
    }
  }, [aplicarCoords]);

  // Pede a geolocalização automaticamente uma única vez ao abrir o app, sem exigir login.
  useEffect(() => {
    if (pediuAutomaticoRef.current) return;
    pediuAutomaticoRef.current = true;
    solicitar();
  }, [solicitar]);

  const distanciaPara = useCallback(
    (m: Mercado | undefined): number | null => {
      if (!coords || !m || typeof m.lat !== 'number' || typeof m.lng !== 'number') return null;
      return haversineM(coords, { lat: m.lat, lng: m.lng });
    },
    [coords],
  );

  const distanciaEfetiva = useCallback(
    (m: Mercado | undefined): number => distanciaMercadoM(m, coords),
    [coords],
  );

  const value = useMemo<GeolocalizacaoCtx>(
    () => ({
      coords,
      temLocalizacao: coords !== null,
      status,
      erro,
      atualizadaEm,
      solicitar,
      definirPosicao,
      capturarPosicao,
      distanciaPara,
      distanciaEfetiva,
    }),
    [coords, status, erro, atualizadaEm, solicitar, definirPosicao, capturarPosicao, distanciaPara, distanciaEfetiva],
  );

  return <GeoContext.Provider value={value}>{children}</GeoContext.Provider>;
}

export function useGeolocalizacao(): GeolocalizacaoCtx {
  const ctx = useContext(GeoContext);
  if (!ctx) throw new Error('useGeolocalizacao deve ser usado dentro de GeolocalizacaoProvider');
  return ctx;
}
