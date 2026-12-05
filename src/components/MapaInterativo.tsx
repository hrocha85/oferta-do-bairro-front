import { Box, Link, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';
import type { Coords, Mercado } from '../data/types';
import { c } from '../theme';
import 'maplibre-gl/dist/maplibre-gl.css';

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty';

type Ponto = { m: Mercado; destaque?: boolean; selecionado?: boolean };

type Props = {
  centro: Coords;
  usuario: Coords | null;
  pontos: Ponto[];
  mercadoSelecionadoId?: string | null;
  onSelecionar?: (id: string) => void;
};

export default function MapaInterativo({ centro, usuario, pontos, mercadoSelecionadoId, onSelecionar }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('maplibre-gl').Map | null>(null);
  const markersRef = useRef<import('maplibre-gl').Marker[]>([]);

  useEffect(() => {
    let cancelado = false;
    let map: import('maplibre-gl').Map | null = null;

    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (cancelado || !containerRef.current) return;

      map = new maplibregl.Map({
        container: containerRef.current,
        style: ESTILO,
        center: [centro.lng, centro.lat],
        zoom: usuario ? 14 : 13,
        attributionControl: { compact: true },
      });
      mapRef.current = map;

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

      map.on('load', () => {
        if (usuario) {
          const el = document.createElement('div');
          el.setAttribute('aria-hidden', 'true');
          el.style.width = '18px';
          el.style.height = '18px';
          el.style.borderRadius = '50%';
          el.style.background = c.azul;
          el.style.border = '3px solid #fff';
          el.style.boxShadow = '0 2px 8px rgba(11, 47, 110, 0.45)';
          new maplibregl.Marker({ element: el }).setLngLat([usuario.lng, usuario.lat]).addTo(map!);
        }
      });
    })();

    return () => {
      cancelado = true;
      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const alvo = usuario ?? centro;
    map.easeTo({ center: [alvo.lng, alvo.lat], duration: 400 });
  }, [centro.lat, centro.lng, usuario?.lat, usuario?.lng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelado = false;
    (async () => {
      const maplibregl = await import('maplibre-gl');
      if (cancelado) return;

      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];

      for (const { m, selecionado, destaque } of pontos) {
        if (typeof m.lat !== 'number' || typeof m.lng !== 'number') continue;

        const el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('aria-label', m.nomeCurto);
        el.style.cursor = 'pointer';
        el.style.border = 'none';
        el.style.background = 'transparent';
        el.style.padding = '0';
        el.style.fontFamily = 'inherit';
        const cor = selecionado ? c.laranja : destaque ? c.verde : c.azul;
        el.innerHTML = `<span style="display:inline-block;background:${cor};color:#fff;font-weight:700;font-size:14px;padding:4px 10px;border-radius:14px;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);white-space:nowrap">${m.nomeCurto}</span>`;

        const popup = new maplibregl.Popup({ offset: 16, closeButton: true }).setHTML(
          `<h3 style="margin:0 0 6px;font-size:16px;font-weight:800">${m.nome}</h3>` +
            `<p style="margin:0 0 8px;font-size:14px;color:#555">${m.endereco}</p>` +
            `<a href="/mercado/${m.id}" style="font-weight:700;color:${c.azul}">Ver ofertas</a>`,
        );

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([m.lng, m.lat])
          .setPopup(popup)
          .addTo(map);

        el.addEventListener('click', () => onSelecionar?.(m.id));

        if (selecionado) popup.addTo(map);
        markersRef.current.push(marker);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [pontos, mercadoSelecionadoId, onSelecionar]);

  useEffect(() => {
    const map = mapRef.current;
    const id = mercadoSelecionadoId;
    if (!map || !id) return;
    const p = pontos.find((x) => x.m.id === id);
    if (p?.m.lat != null && p.m.lng != null) {
      map.easeTo({ center: [p.m.lng, p.m.lat], zoom: Math.max(map.getZoom(), 15), duration: 350 });
    }
  }, [mercadoSelecionadoId, pontos]);

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} aria-label="Mapa de mercados" />
      <Typography
        component="div"
        sx={{
          position: 'absolute',
          left: 8,
          bottom: 4,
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
