import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { capturarGps, DISTANCIA_ATUALIZAR_BAIRRO_M, reverseGeocode } from './geocoding';
import type { Coords, Mercado } from './types';
import { distanciaMercadoM, haversineM } from './util';

export type StatusGeo = 'ocioso' | 'buscando' | 'permitido' | 'negado' | 'indisponivel' | 'erro';

interface GeoSalva {
  lat: number;
  lng: number;
  atualizadaEm: number;
  bairroGeocodado?: string;
  cidadeGeocodada?: string;
  geocodeLat?: number;
  geocodeLng?: number;
}

export interface GeolocalizacaoCtx {
  coords: Coords | null;
  temLocalizacao: boolean;
  bairroGeocodado: string | null;
  cidadeGeocodada: string | null;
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
        bairroGeocodado: typeof parsed.bairroGeocodado === 'string' ? parsed.bairroGeocodado : undefined,
        cidadeGeocodada: typeof parsed.cidadeGeocodada === 'string' ? parsed.cidadeGeocodada : undefined,
        geocodeLat: typeof parsed.geocodeLat === 'number' ? parsed.geocodeLat : undefined,
        geocodeLng: typeof parsed.geocodeLng === 'number' ? parsed.geocodeLng : undefined,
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

function precisaRegeocodificar(
  coords: Coords,
  geocodeLat: number | undefined,
  geocodeLng: number | undefined,
  bairro: string | null,
): boolean {
  if (!bairro) return true;
  if (geocodeLat === undefined || geocodeLng === undefined) return true;
  return haversineM(coords, { lat: geocodeLat, lng: geocodeLng }) > DISTANCIA_ATUALIZAR_BAIRRO_M;
}

const GeoContext = createContext<GeolocalizacaoCtx | null>(null);

export function GeolocalizacaoProvider({ children }: { children: ReactNode }) {
  const inicial = useMemo(() => carregarGeoSalva(), []);
  const [coords, setCoords] = useState<Coords | null>(() => (inicial ? { lat: inicial.lat, lng: inicial.lng } : null));
  const [atualizadaEm, setAtualizadaEm] = useState<number | null>(() => inicial?.atualizadaEm ?? null);
  const [bairroGeocodado, setBairroGeocodado] = useState<string | null>(() => inicial?.bairroGeocodado ?? null);
  const [cidadeGeocodada, setCidadeGeocodada] = useState<string | null>(() => inicial?.cidadeGeocodada ?? null);
  const [status, setStatus] = useState<StatusGeo>(() => (inicial ? 'permitido' : 'ocioso'));
  const [erro, setErro] = useState<string | null>(null);
  const pediuAutomaticoRef = useRef(false);
  const geoSalvaRef = useRef<GeoSalva | null>(inicial);
  const regeocodeEmAndamento = useRef(false);
  const watchIdRef = useRef<number | null>(null);

  const persistir = useCallback((nova: Coords, agora: number, bairro?: string | null, cidade?: string | null, geocode?: Coords | null) => {
    const prev = geoSalvaRef.current;
    const g: GeoSalva = {
      lat: nova.lat,
      lng: nova.lng,
      atualizadaEm: agora,
      bairroGeocodado: bairro ?? prev?.bairroGeocodado,
      cidadeGeocodada: cidade ?? prev?.cidadeGeocodada,
      geocodeLat: geocode?.lat ?? prev?.geocodeLat,
      geocodeLng: geocode?.lng ?? prev?.geocodeLng,
    };
    geoSalvaRef.current = g;
    salvarGeo(g);
  }, []);

  const atualizarGeocodigo = useCallback(
    async (pos: Coords) => {
      const prev = geoSalvaRef.current;
      if (
        !precisaRegeocodificar(pos, prev?.geocodeLat, prev?.geocodeLng, prev?.bairroGeocodado ?? null) ||
        regeocodeEmAndamento.current
      ) {
        return;
      }
      regeocodeEmAndamento.current = true;
      try {
        const local = await reverseGeocode(pos.lat, pos.lng);
        if (!local) return;
        setBairroGeocodado(local.bairro);
        setCidadeGeocodada(local.cidade);
        const agora = Date.now();
        persistir(pos, agora, local.bairro, local.cidade, pos);
      } finally {
        regeocodeEmAndamento.current = false;
      }
    },
    [persistir],
  );

  const aplicarCoords = useCallback(
    (nova: Coords) => {
      const agora = Date.now();
      setCoords(nova);
      setAtualizadaEm(agora);
      setStatus('permitido');
      setErro(null);
      persistir(nova, agora);
      void atualizarGeocodigo(nova);
    },
    [persistir, atualizarGeocodigo],
  );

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
        aplicarCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          limparGeoSalva();
          geoSalvaRef.current = null;
          setCoords(null);
          setAtualizadaEm(null);
          setBairroGeocodado(null);
          setCidadeGeocodada(null);
          setStatus('negado');
          setErro('Permissão de localização negada.');
          return;
        }
        setStatus('erro');
        setErro('Não foi possível obter sua localização agora.');
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }, [aplicarCoords]);

  const definirPosicao = useCallback(
    (nova: Coords) => {
      aplicarCoords(nova);
    },
    [aplicarCoords],
  );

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
        geoSalvaRef.current = null;
        setCoords(null);
        setAtualizadaEm(null);
        setBairroGeocodado(null);
        setCidadeGeocodada(null);
        setStatus('negado');
        setErro('Permissão de localização negada.');
      } else {
        setStatus('erro');
        setErro('Não foi possível obter sua localização agora.');
      }
      throw err;
    }
  }, [aplicarCoords]);

  useEffect(() => {
    if (pediuAutomaticoRef.current) return;
    pediuAutomaticoRef.current = true;
    solicitar();
  }, [solicitar]);

  // Observa movimento do GPS e recalcula bairro após 300 m.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    if (status !== 'permitido' && status !== 'buscando' && status !== 'erro') return;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const nova: Coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords((ant) => {
          if (ant && haversineM(ant, nova) < 15) return ant;
          const agora = Date.now();
          setAtualizadaEm(agora);
          persistir(nova, agora);
          void atualizarGeocodigo(nova);
          return nova;
        });
      },
      () => {
        /* ignora erros transitórios do watch */
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 },
    );
    watchIdRef.current = id;
    return () => {
      if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    };
  }, [status, persistir, atualizarGeocodigo]);

  const geocodeInicialFeito = useRef(false);
  useEffect(() => {
    if (geocodeInicialFeito.current || !coords || status !== 'permitido') return;
    geocodeInicialFeito.current = true;
    void atualizarGeocodigo(coords);
  }, [coords, status, atualizarGeocodigo]);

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
      bairroGeocodado,
      cidadeGeocodada,
      status,
      erro,
      atualizadaEm,
      solicitar,
      definirPosicao,
      capturarPosicao,
      distanciaPara,
      distanciaEfetiva,
    }),
    [
      coords,
      bairroGeocodado,
      cidadeGeocodada,
      status,
      erro,
      atualizadaEm,
      solicitar,
      definirPosicao,
      capturarPosicao,
      distanciaPara,
      distanciaEfetiva,
    ],
  );

  return <GeoContext.Provider value={value}>{children}</GeoContext.Provider>;
}

export function useGeolocalizacao(): GeolocalizacaoCtx {
  const ctx = useContext(GeoContext);
  if (!ctx) throw new Error('useGeolocalizacao deve ser usado dentro de GeolocalizacaoProvider');
  return ctx;
}