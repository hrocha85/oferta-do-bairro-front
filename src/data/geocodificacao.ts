import type { FeatureFlags, Location } from '../config/featureFlags';
import { cidadesAtivas } from '../config/featureFlags';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const HEADERS: HeadersInit = {
  Accept: 'application/json',
  'Accept-Language': 'pt-BR',
  'User-Agent': 'OfertaDoBairro/1.0 (PWA hiperlocal; contato: hrocha85@gmail.com)',
};

/** Viewbox cobrindo Santos e São Vicente (minlon,minlat,maxlon,maxlat). */
export const VIEWBOX_SANTOS_SV = '-46.48,-24.08,-46.28,-23.92';

export interface LocalizacaoResolvida {
  bairro: string;
  cidade: string;
  lat: number;
  lng: number;
  /** Texto exibido no campo (bairro · cidade ou endereço completo). */
  rotulo: string;
}

interface EnderecoNominatim {
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city_district?: string;
  city?: string;
  town?: string;
  municipality?: string;
  village?: string;
  road?: string;
  house_number?: string;
  state?: string;
}

interface NominatimReverse {
  lat: string;
  lon: string;
  display_name?: string;
  address?: EnderecoNominatim;
}

interface NominatimSearch extends NominatimReverse {
  place_id: number;
}

const cache = new Map<string, unknown>();

function chaveCache(tipo: string, id: string) {
  return `${tipo}:${id}`;
}

function normalizarTxt(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

export function extrairBairro(a: EnderecoNominatim | undefined): string {
  if (!a) return '';
  return (
    a.suburb ||
    a.neighbourhood ||
    a.quarter ||
    a.city_district ||
    ''
  ).trim();
}

export function extrairCidade(a: EnderecoNominatim | undefined): string {
  if (!a) return '';
  return (a.city || a.town || a.municipality || a.village || '').trim();
}

export function cidadePermitida(flags: FeatureFlags, nomeCidade: string): Location | null {
  const n = normalizarTxt(nomeCidade);
  if (!n) return null;
  return cidadesAtivas(flags).find((l) => normalizarTxt(l.nome) === n) ?? null;
}

export function mensagemCidadesPermitidas(flags: FeatureFlags): string {
  const nomes = cidadesAtivas(flags).map((l) => l.nome);
  if (nomes.length <= 1) return `Por enquanto o Oferta do Bairro só funciona em ${nomes[0] ?? 'sua região'}.`;
  const ult = nomes.pop();
  return `Por enquanto o Oferta do Bairro só funciona em ${nomes.join(', ')} e ${ult}.`;
}

function rotuloBairroCidade(bairro: string, cidade: string): string {
  if (bairro && cidade) return `${bairro} · ${cidade}`;
  return bairro || cidade;
}

function resolverDeEndereco(
  a: EnderecoNominatim | undefined,
  lat: number,
  lng: number,
  display?: string,
): LocalizacaoResolvida | null {
  const cidade = extrairCidade(a);
  const bairro = extrairBairro(a);
  if (!cidade && !bairro) {
    if (!display) return null;
    return { bairro: display, cidade: '', lat, lng, rotulo: display };
  }
  const rotulo = rotuloBairroCidade(bairro, cidade);
  return { bairro: bairro || cidade, cidade, lat, lng, rotulo };
}

export async function geocodificarReversa(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<LocalizacaoResolvida | null> {
  const k = chaveCache('rev', `${lat.toFixed(5)},${lng.toFixed(5)}`);
  const hit = cache.get(k);
  if (hit !== undefined) return hit as LocalizacaoResolvida | null;

  const url = new URL(`${NOMINATIM}/reverse`);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('zoom', '18');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'pt-BR');

  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) {
    cache.set(k, null);
    return null;
  }
  const data = (await res.json()) as NominatimReverse;
  const parsed = resolverDeEndereco(data.address, lat, lng, data.display_name);
  cache.set(k, parsed);
  return parsed;
}

export function formatarSugestao(item: NominatimSearch): string {
  const a = item.address;
  const rua = [a?.road, a?.house_number].filter(Boolean).join(', ');
  const bairro = extrairBairro(a);
  const cidade = extrairCidade(a);
  const partes = [rua, bairro, cidade].filter(Boolean);
  if (partes.length) return partes.join(' – ');
  return item.display_name?.split(',').slice(0, 3).join(' – ') ?? '';
}

export function localizacaoDaSugestao(item: NominatimSearch): LocalizacaoResolvida | null {
  const lat = parseFloat(item.lat);
  const lng = parseFloat(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const cidade = extrairCidade(item.address);
  const bairro = extrairBairro(item.address);
  const rotulo = formatarSugestao(item);
  return {
    bairro: bairro || cidade,
    cidade,
    lat,
    lng,
    rotulo,
  };
}

export async function buscarEnderecos(
  termo: string,
  signal?: AbortSignal,
): Promise<NominatimSearch[]> {
  const t = termo.trim();
  if (t.length < 3) return [];
  const k = chaveCache('search', t.toLowerCase());
  const hit = cache.get(k);
  if (hit !== undefined) return hit as NominatimSearch[];

  const url = new URL(`${NOMINATIM}/search`);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('q', t);
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('countrycodes', 'br');
  url.searchParams.set('limit', '6');
  url.searchParams.set('accept-language', 'pt-BR');
  url.searchParams.set('viewbox', VIEWBOX_SANTOS_SV);
  url.searchParams.set('bounded', '1');

  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) {
    cache.set(k, []);
    return [];
  }
  const data = (await res.json()) as NominatimSearch[];
  cache.set(k, data);
  return data;
}

export function filtrarSugestoesCidadesAtivas(
  itens: NominatimSearch[],
  flags: FeatureFlags,
): NominatimSearch[] {
  return itens.filter((item) => {
    const cidade = extrairCidade(item.address);
    return cidadePermitida(flags, cidade) !== null;
  });
}

export function obterPosicaoGps(timeoutMs = 10000): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('indisponivel'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300000 },
    );
  });
}