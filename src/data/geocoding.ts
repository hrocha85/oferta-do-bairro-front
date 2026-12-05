import type { Coords } from './types';
import { norm } from './util';

/** Bbox [oeste, sul, leste, norte] cobrindo Santos e São Vicente (SP). */
export const BBOX_SANTOS_SV: [number, number, number, number] = [-46.48, -24.06, -46.12, -23.82];

const UA = 'OfertaDoBairro/0.1 (+https://ofertadobairro.upbase.com.br; contato hrocha85@gmail.com)';

const CIDADES_OK = new Set(['santos', 'sao vicente']);

export function cidadeLancamentoPermitida(nomeCidade: string | undefined | null): boolean {
  if (!nomeCidade?.trim()) return false;
  return CIDADES_OK.has(norm(nomeCidade));
}

export function extrairCidade(parts: Record<string, string | undefined>): string | undefined {
  return parts.city || parts.town || parts.municipality || parts.county || parts.state_district;
}

export function extrairBairro(parts: Record<string, string | undefined>): string {
  return (
    parts.suburb ||
    parts.neighbourhood ||
    parts.quarter ||
    parts.city_district ||
    parts.district ||
    parts.village ||
    ''
  ).trim();
}

export function rotuloLocal(bairro: string, cidade: string): string {
  const b = bairro.trim();
  const c = cidade.trim();
  if (b && c) return `${b} · ${c}`;
  return b || c || '';
}

export interface SugestaoLocal {
  id: string;
  rotulo: string;
  bairro: string;
  cidade: string;
  coords: Coords;
}

function soDigitosCep(q: string): string | null {
  const d = q.replace(/\D/g, '');
  return d.length === 8 ? d : null;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': UA } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Reverse geocode: Nominatim, fallback Photon. */
export async function reverseGeocode(lat: number, lng: number): Promise<SugestaoLocal | null> {
  type NomV2 = {
    address?: Record<string, string>;
    display_name?: string;
  };

  const nom = await fetchJson<NomV2>(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=pt-BR&lat=${lat}&lon=${lng}`,
  );
  if (nom?.address) {
    const cidade = extrairCidade(nom.address) ?? '';
    const bairro = extrairBairro(nom.address) || cidade;
    if (cidade) {
      return {
        id: `rev-${lat}-${lng}`,
        rotulo: rotuloLocal(bairro, cidade),
        bairro,
        cidade,
        coords: { lat, lng },
      };
    }
  }

  const photon = await fetchJson<PhotonRes>(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=pt`);
  const feat = photon?.features?.[0];
  const p = feat?.properties;
  if (p) {
    const cidade = p.city || p.town || p.county || '';
    const bairro = p.district || p.locality || p.name || cidade;
    const coord = feat?.geometry?.coordinates;
    const coords = coord ? { lat: coord[1], lng: coord[0] } : { lat, lng };
    if (cidade) {
      return {
        id: `rev-p-${lat}-${lng}`,
        rotulo: rotuloLocal(bairro, cidade),
        bairro,
        cidade,
        coords,
      };
    }
  }
  return null;
}

type PhotonFeat = { properties?: Record<string, string>; geometry?: { coordinates?: [number, number] } };

function mapearPhoton(features: PhotonFeat[] | undefined): SugestaoLocal[] {
  if (!features?.length) return [];
  const out: SugestaoLocal[] = [];
  for (const f of features) {
    const p = f.properties;
    const coord = f.geometry?.coordinates;
    if (!p || !coord) continue;
    const cidade = p.city || p.town || p.county || '';
    if (!cidadeLancamentoPermitida(cidade)) continue;
    const bairro = p.district || p.locality || p.name || cidade;
    out.push({
      id: `ph-${coord[1]}-${coord[0]}-${out.length}`,
      rotulo: rotuloLocal(bairro, cidade),
      bairro,
      cidade,
      coords: { lat: coord[1], lng: coord[0] },
    });
  }
  return out;
}

type PhotonRes = { features?: PhotonFeat[] };

async function buscarPhoton(q: string): Promise<SugestaoLocal[]> {
  const [w, s, e, n] = BBOX_SANTOS_SV;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=pt&bbox=${w},${s},${e},${n}&limit=12`;
  const data = await fetchJson<PhotonRes>(url);
  return mapearPhoton(data?.features).slice(0, 8);
}

async function buscarNominatim(q: string): Promise<SugestaoLocal[]> {
  const [w, s, e, n] = BBOX_SANTOS_SV;
  type NomSearch = { lat?: string; lon?: string; display_name?: string; address?: Record<string, string> }[];
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=pt-BR&countrycodes=br` +
    `&viewbox=${w},${n},${e},${s}&bounded=1&limit=12&q=${encodeURIComponent(q)}`;
  const rows = await fetchJson<NomSearch>(url);
  if (!rows?.length) return [];
  const out: SugestaoLocal[] = [];
  for (const row of rows) {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const addr = row.address ?? {};
    const cidade = extrairCidade(addr) ?? '';
    if (!cidadeLancamentoPermitida(cidade)) continue;
    const bairro = extrairBairro(addr) || cidade;
    out.push({
      id: `nom-${lat}-${lng}-${out.length}`,
      rotulo: row.display_name?.split(',')[0]?.trim() || rotuloLocal(bairro, cidade),
      bairro,
      cidade,
      coords: { lat, lng },
    });
  }
  return out.slice(0, 8);
}

async function geocodeViaCep(cep: string): Promise<SugestaoLocal | null> {
  type Via = { localidade?: string; bairro?: string; uf?: string; erro?: boolean };
  const v = await fetchJson<Via>(`https://viacep.com.br/ws/${cep}/json/`);
  if (!v || v.erro || !v.localidade) return null;
  if (!cidadeLancamentoPermitida(v.localidade)) return null;
  const bairro = (v.bairro || v.localidade).trim();
  const query = `${bairro}, ${v.localidade}, ${v.uf ?? 'SP'}, Brasil`;
  const sugestoes = await buscarPhoton(query);
  const hit = sugestoes[0];
  if (hit) {
    return { ...hit, bairro: v.bairro?.trim() || hit.bairro, rotulo: rotuloLocal(v.bairro?.trim() || hit.bairro, v.localidade) };
  }
  const nom = await buscarNominatim(query);
  return nom[0] ?? null;
}

/** Autocomplete de bairro/endereço/CEP restrito a Santos e São Vicente. */
export async function buscarSugestoesLocal(q: string): Promise<SugestaoLocal[]> {
  const texto = q.trim();
  if (texto.length < 2) return [];

  const cep = soDigitosCep(texto);
  if (cep) {
    const um = await geocodeViaCep(cep);
    return um ? [um] : [];
  }

  const photon = await buscarPhoton(texto);
  if (photon.length >= 3) return photon;
  const nominatim = await buscarNominatim(texto);
  const ids = new Set(photon.map((s) => `${s.coords.lat.toFixed(4)}:${s.coords.lng.toFixed(4)}`));
  for (const s of nominatim) {
    const k = `${s.coords.lat.toFixed(4)}:${s.coords.lng.toFixed(4)}`;
    if (!ids.has(k)) photon.push(s);
  }
  return photon.slice(0, 8);
}

/** GPS com timeout do navegador + timeout de segurança em JS. */
export function capturarGps(opcoes?: { timeoutMs?: number; enableHighAccuracy?: boolean }): Promise<GeolocationPosition> {
  const timeoutMs = opcoes?.timeoutMs ?? 15_000;
  const enableHighAccuracy = opcoes?.enableHighAccuracy ?? true;

  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('indisponivel'));
      return;
    }
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safety);
      fn();
    };

    const safety = window.setTimeout(() => {
      finish(() => reject(new Error('timeout')));
    }, timeoutMs + 2_000);

    navigator.geolocation.getCurrentPosition(
      (pos) => finish(() => resolve(pos)),
      (err) => finish(() => reject(err)),
      { enableHighAccuracy, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}