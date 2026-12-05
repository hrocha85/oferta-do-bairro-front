import { Box, Link, Typography } from '@mui/material';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import type { Coords } from '../data/types';
import { c } from '../theme';
import { criarElementoPino, ehCamadaPoiRuido, type PontoMapa } from './mapaPin';

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty';

type Props = {
  centro: Coords;
  usuario: Coords | null;
  pontos: PontoMapa[];
  mercadoSelecionadoId?: string | null;
  selecaoSeq?: number;
  paddingInferior?: number;
  onSelecionar?: (id: string) => void;
};

function ocultarPoisBase(map: maplibregl.Map) {
  const layers = map.getStyle()?.layers;
  if (!layers) return;
  for (const layer of layers) {
    const sourceLayer = 'source-layer' in layer && typeof layer['source-layer'] === 'string'
      ? layer['source-layer']
      : undefined;
    if (ehCamadaPoiRuido({ id: layer.id, type: layer.type, 'source-layer': sourceLayer })) {
      try {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } catch {
        // Ignora camadas que não aceitam visibility
      }
    }
  }
}

export default function MapaInterativo({
  centro,
  usuario,
  pontos,
  mercadoSelecionadoId,
  selecaoSeq = 0,
  paddingInferior = 28,
  onSelecionar,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Inicializa o mapa de forma síncrona (MapaInterativo já é lazy-loaded) e sinaliza mapReady via estado
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: ESTILO,
      center: [centro.lng, centro.lat],
      zoom: usuario ? 14 : 13.5,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    setMapReady(true);

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    const aplicarLimpezaPois = () => ocultarPoisBase(map);
    map.on('style.load', aplicarLimpezaPois);
    map.on('load', aplicarLimpezaPois);
    if (map.isStyleLoaded()) aplicarLimpezaPois();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        map.resize();
      });
      ro.observe(container);
    }

    return () => {
      ro?.disconnect();
      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marcador da posição do usuário (reage inclusive quando o GPS resolve após o load do mapa)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!usuario || !Number.isFinite(usuario.lat) || !Number.isFinite(usuario.lng)) return;

    const el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.width = '18px';
    el.style.height = '18px';
    el.style.borderRadius = '50%';
    el.style.background = c.azul;
    el.style.border = `3px solid ${c.paper}`;
    el.style.boxShadow = '0 0 0 5px rgba(26, 63, 128, 0.22), 0 2px 8px rgba(11, 47, 110, 0.45)';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '1';

    userMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([usuario.lng, usuario.lat])
      .addTo(map);
  }, [mapReady, usuario?.lat, usuario?.lng]);

  // Pinos das lojas com ofertas ativas (cor da rede/loja, inicial e badge com contagem de ofertas)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    markersRef.current.forEach((mk) => mk.remove());
    markersRef.current = [];

    // Adiciona o pino selecionado por último para garantir que fique sempre acima dos demais
    const ordenados = [...pontos].sort((a, b) => Number(!!a.selecionado) - Number(!!b.selecionado));

    for (const ponto of ordenados) {
      const { m } = ponto;
      if (typeof m.lat !== 'number' || typeof m.lng !== 'number') continue;
      if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) continue;

      const el = criarElementoPino(ponto);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelecionar?.(m.id);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([m.lng, m.lat])
        .addTo(map);

      markersRef.current.push(marker);
    }
  }, [mapReady, pontos, onSelecionar]);

  // Centraliza o mapa na loja selecionada respeitando a área ocupada pela busca e pelo bottom sheet
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const altura = containerRef.current?.clientHeight ?? 600;
    const maxPad = Math.max(0, Math.floor(altura * 0.72));
    const padTop = Math.min(120, Math.floor(maxPad * 0.35));
    const padBottom = Math.min(paddingInferior, Math.max(0, maxPad - padTop));
    const padding = { top: padTop, bottom: padBottom, left: 24, right: 24 };

    if (mercadoSelecionadoId) {
      const p = pontos.find((x) => x.m.id === mercadoSelecionadoId);
      if (p && typeof p.m.lat === 'number' && typeof p.m.lng === 'number' && Number.isFinite(p.m.lat) && Number.isFinite(p.m.lng)) {
        map.easeTo({
          center: [p.m.lng, p.m.lat],
          zoom: Math.max(map.getZoom(), 14.8),
          padding,
          duration: 350,
        });
        return;
      }
    }

    const alvo = usuario ?? centro;
    map.easeTo({
      center: [alvo.lng, alvo.lat],
      padding,
      duration: 350,
    });
  }, [mapReady, mercadoSelecionadoId, selecaoSeq, pontos, centro.lat, centro.lng, usuario?.lat, usuario?.lng, paddingInferior]);

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        '& .maplibregl-ctrl-bottom-right': {
          bottom: paddingInferior > 100 ? `${paddingInferior}px` : '8px',
          transition: 'bottom 180ms ease',
        },
        '& .maplibregl-ctrl-bottom-left': {
          display: 'none',
        },
      }}
    >
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} aria-label="Mapa de mercados" />
      <Typography
        component="div"
        sx={{
          position: 'absolute',
          left: 8,
          bottom: paddingInferior > 100 ? paddingInferior + 4 : 4,
          zIndex: 2,
          fontSize: 10,
          color: c.cinza,
          bgcolor: 'rgba(255,255,255,.85)',
          px: '6px',
          py: '2px',
          borderRadius: '4px',
          pointerEvents: 'none',
          maxWidth: '92%',
        }}
      >
        ©{' '}
        <Link href="https://openfreemap.org" target="_blank" rel="noopener noreferrer" sx={{ pointerEvents: 'auto', fontSize: 10 }}>
          OpenFreeMap
        </Link>
        {' · '}
        <Link href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" sx={{ pointerEvents: 'auto', fontSize: 10 }}>
          OpenStreetMap
        </Link>
      </Typography>
    </Box>
  );
}
