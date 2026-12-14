import { Box, Link, Typography } from '@mui/material';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { haversineM } from '../data/util';
import type { Coords } from '../data/types';
import { c } from '../theme';
import { agruparPorProximidade, criarElementoGrupo } from './mapaAgrupar';
import { criarElementoPino, ehCamadaPoiRuido, type PontoMapa } from './mapaPin';

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty';

/** Busca + chips no topo do mapa ocupam cerca de 114 px. */
const PADDING_TOPO = 124;
/** Pinos mais próximos que isso (em px na tela) viram uma bolha com a quantidade de lojas. */
const RAIO_AGRUPAR_PX = 38;
/** Acima deste zoom os pinos nunca são agrupados. */
const ZOOM_SEM_AGRUPAR = 16;
/** Folga acima do pino selecionado para o balão com o nome da loja. */
const ALTURA_BALAO = 64;
/** Metade da largura máxima do balão com o nome da loja: o pino precisa ficar mais longe da borda que isso. */
const MARGEM_BALAO_X = 96;

type Props = {
  centro: Coords;
  usuario: Coords | null;
  pontos: PontoMapa[];
  mercadoSelecionadoId?: string | null;
  /** Aumenta a cada seleção feita pelo usuário (pino ou carrossel). */
  selecaoSeq?: number;
  /** Altura (px) coberta pelo painel inferior: o mapa enquadra tudo na área visível acima dela. */
  paddingInferior?: number;
  /** Em telas pequenas os controles de zoom e a atribuição sobem junto com o painel. */
  controlesAcimaDoPainel?: boolean;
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

const coordsOk = (m: { lat?: number; lng?: number }): m is { lat: number; lng: number } =>
  typeof m.lat === 'number' && typeof m.lng === 'number' && Number.isFinite(m.lat) && Number.isFinite(m.lng);

export default function MapaInterativo({
  centro,
  usuario,
  pontos,
  mercadoSelecionadoId,
  selecaoSeq = 0,
  paddingInferior = 28,
  controlesAcimaDoPainel = false,
  onSelecionar,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const renderPinosRef = useRef<() => void>(() => {});
  const pontosRef = useRef(pontos);
  pontosRef.current = pontos;
  const paddingRef = useRef(paddingInferior);
  paddingRef.current = paddingInferior;
  const onSelecionarRef = useRef(onSelecionar);
  onSelecionarRef.current = onSelecionar;
  const jaEnquadrou = useRef(false);
  const padAplicado = useRef({ top: 0, bottom: 0, left: 0, right: 0 });
  const selRef = useRef({ id: mercadoSelecionadoId, seq: selecaoSeq });
  selRef.current = { id: mercadoSelecionadoId, seq: selecaoSeq };
  const [mapReady, setMapReady] = useState(false);

  /** Área do mapa que não fica sob a busca nem sob o painel. */
  const calcularPadding = () => {
    const altura = containerRef.current?.clientHeight ?? 600;
    const top = Math.min(PADDING_TOPO, Math.floor(altura * 0.3));
    const bottom = Math.max(0, Math.min(paddingRef.current + 12, altura - top - 120));
    // à direita fica o controle de zoom (+/−), por isso a folga maior
    return { top, bottom, left: 32, right: 56 };
  };

  /** Calcula o padding e o registra como o que o mapa está usando (para as próximas comparações). */
  const aplicarPadding = () => {
    padAplicado.current = calcularPadding();
    return padAplicado.current;
  };

  /** O pino (com o balão do nome) cabe na área livre, acima do painel e longe das bordas? */
  const pinoVisivel = (px: { x: number; y: number }, pad: { top: number; bottom: number }, dy = 0) => {
    const w = containerRef.current?.clientWidth ?? 390;
    const h = containerRef.current?.clientHeight ?? 600;
    const y = px.y + dy;
    return px.x > MARGEM_BALAO_X && px.x < w - MARGEM_BALAO_X && y > pad.top + ALTURA_BALAO && y < h - pad.bottom;
  };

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
    // Reagrupa os pinos quando a visão muda (zoom/arrastar terminou)
    map.on('moveend', () => renderPinosRef.current());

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
      jaEnquadrou.current = false;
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

  // Pinos das lojas (cor da rede, logo/inicial e badge com a contagem de ofertas); pinos sobrepostos viram bolhas
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const renderizar = () => {
      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];

      const lista = pontosRef.current.filter((p) => coordsOk(p.m));
      const porId = new Map(lista.map((p) => [p.m.id, p]));
      const agrupar = map.getZoom() < ZOOM_SEM_AGRUPAR;
      const fixos = new Set(lista.filter((p) => p.selecionado).map((p) => p.m.id));
      const grupos = agrupar
        ? agruparPorProximidade(
            lista.map((p) => {
              const px = map.project([p.m.lng as number, p.m.lat as number]);
              return { id: p.m.id, x: px.x, y: px.y };
            }),
            RAIO_AGRUPAR_PX,
            fixos,
          )
        : lista.map((p) => ({ ids: [p.m.id], x: 0, y: 0 }));

      // O pino selecionado é adicionado por último para ficar sempre acima dos demais
      grupos.sort((a, b) => Number(a.ids.some((id) => fixos.has(id))) - Number(b.ids.some((id) => fixos.has(id))));

      for (const g of grupos) {
        if (g.ids.length === 1) {
          const ponto = porId.get(g.ids[0]);
          if (!ponto) continue;
          const el = criarElementoPino(ponto);
          el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            onSelecionarRef.current?.(ponto.m.id);
          });
          markersRef.current.push(
            new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([ponto.m.lng as number, ponto.m.lat as number]).addTo(map),
          );
          continue;
        }
        const membros = g.ids.map((id) => porId.get(id)).filter((x): x is PontoMapa => !!x);
        const centroGrupo = map.unproject([g.x, g.y]);
        const el = criarElementoGrupo(membros.length);
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const b = new maplibregl.LngLatBounds();
          for (const x of membros) b.extend([x.m.lng as number, x.m.lat as number]);
          map.fitBounds(b, { padding: { ...aplicarPadding(), top: 140, left: 48, right: 56 }, maxZoom: 17, duration: 400 });
        });
        markersRef.current.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(centroGrupo).addTo(map));
      }
    };

    renderPinosRef.current = renderizar;
    renderizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pontos]);

  // Enquadra todas as lojas na área visível (acima do painel) quando o conjunto de lojas muda
  const assinatura = useMemo(
    () => pontos.filter((p) => coordsOk(p.m)).map((p) => p.m.id).sort().join('|') + (usuario ? '|u' : ''),
    [pontos, usuario],
  );
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const lojas = pontosRef.current.map((p) => p.m).filter(coordsOk) as { lat: number; lng: number }[];
    if (lojas.length === 0) return;

    const b = new maplibregl.LngLatBounds();
    for (const m of lojas) b.extend([m.lng, m.lat]);
    // inclui o usuário só se ele estiver na região das lojas (não esticar o mapa por quem está longe)
    if (usuario && Number.isFinite(usuario.lat) && Number.isFinite(usuario.lng)) {
      const ctr = b.getCenter();
      if (haversineM({ lat: ctr.lat, lng: ctr.lng }, usuario) < 20_000) b.extend([usuario.lng, usuario.lat]);
    }
    const primeira = !jaEnquadrou.current;
    jaEnquadrou.current = true;
    map.fitBounds(b, { padding: aplicarPadding(), maxZoom: 15, duration: primeira ? 0 : 400 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, assinatura]);

  // Quando o painel abre/recolhe, a área visível muda: mantém o foco (e a loja selecionada) dentro dela
  const primeiroPadding = useRef(true);
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (primeiroPadding.current) { primeiroPadding.current = false; return; }
    const velho = padAplicado.current;
    const pad = aplicarPadding();
    const { id, seq } = selRef.current;
    const p = seq > 0 && id ? pontosRef.current.find((x) => x.m.id === id) : undefined;
    if (p && coordsOk(p.m)) {
      // ao mudar só o padding o mapa desloca o conteúdo metade da diferença na vertical
      const px = map.project([p.m.lng as number, p.m.lat as number]);
      const dy = -(pad.bottom - velho.bottom) / 2;
      if (map.isMoving() || !pinoVisivel(px, pad, dy)) {
        map.easeTo({ center: [p.m.lng as number, p.m.lat as number], zoom: Math.max(map.getZoom(), 13), padding: pad, duration: 350 });
        return;
      }
    }
    map.easeTo({ padding: pad, duration: 250 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, paddingInferior]);

  // Seleção feita pelo usuário: só move o mapa se a loja estiver fora da área visível (não muda o zoom escolhido)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || selecaoSeq === 0 || !mercadoSelecionadoId) return;
    const p = pontosRef.current.find((x) => x.m.id === mercadoSelecionadoId);
    if (!p || !coordsOk(p.m)) return;
    const pad = calcularPadding();
    if (pinoVisivel(map.project([p.m.lng as number, p.m.lat as number]), pad)) return;
    map.easeTo({ center: [p.m.lng as number, p.m.lat as number], zoom: Math.max(map.getZoom(), 13), padding: aplicarPadding(), duration: 350 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, selecaoSeq]);

  const elevar = controlesAcimaDoPainel;
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        // contém o z-index dos pinos/controles do mapa: nada do mapa passa por cima da busca nem do painel
        zIndex: 0,
        isolation: 'isolate',
        '& .maplibregl-ctrl-bottom-right': {
          bottom: elevar ? `${paddingInferior}px` : '8px',
          transition: 'bottom 240ms ease',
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
          bottom: elevar ? paddingInferior + 4 : 4,
          transition: 'bottom 240ms ease',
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
