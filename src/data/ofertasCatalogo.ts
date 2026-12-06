import { inferirCategoriaIlustracao } from './categoriaIlustracao';
import { hojeIsoSP, isoParaDdMm } from './tempoSP';
import type { Categoria, Fonte, Mercado, Oferta, TipoFoto } from './types';

export interface LojaJson {
  id: string;
  nome: string;
  nomeCurto: string;
  lat: number | null;
  lng: number | null;
  endereco: string;
  horario: string | null;
  contato: Mercado['contato'];
  cidadeIbge?: string;
  ficticio?: boolean;
  rede?: string;
}

export interface OfertaCompactaJson {
  id: string;
  mercadoIds: string[];
  nome: string;
  preco: number;
  precoDe?: number | null;
  mediaBairro: number;
  categoria: Categoria;
  foto?: TipoFoto | string;
  fonte: Fonte | string;
  fonteUrl?: string;
  validade?: string;
  validadeInicio?: string;
  validadeFim?: string;
  confirmacoes?: number;
  unidade?: string;
  marca?: string;
  observacao?: string;
  imagemUrl?: string;
  imagemLojaUrl?: string;
}

export function ofertaVigente(o: Pick<Oferta, 'validadeInicio' | 'validadeFim' | 'emRevisao'>): boolean {
  if (o.emRevisao) return false;
  const hoje = hojeIsoSP();
  if (o.validadeInicio && o.validadeInicio > hoje) return false;
  if (o.validadeFim && o.validadeFim < hoje) return false;
  return true;
}

export function rotuloValidade(o: Pick<Oferta, 'validade' | 'validadeFim'>): string {
  const hoje = hojeIsoSP();
  if (o.validadeFim === hoje) return 'Só hoje';
  if (o.validadeFim) return `Válida até ${isoParaDdMm(o.validadeFim)}`;
  if (o.validade) return `Válida até ${o.validade}`;
  return 'Atualizado hoje';
}

export function precoAnterior(o: Pick<Oferta, 'precoDe' | 'mediaBairro' | 'preco'>): number | null {
  if (o.precoDe != null && o.precoDe > o.preco + 0.009) return o.precoDe;
  if (o.mediaBairro > o.preco + 0.009) return o.mediaBairro;
  return null;
}

function urlImagemOpcional(s?: string | null): string | undefined {
  const t = s?.trim();
  return t ? t : undefined;
}

export function expandirOfertas(compactas: OfertaCompactaJson[]): Oferta[] {
  const out: Oferta[] = [];
  for (const row of compactas) {
    const ids = row.mercadoIds?.length ? row.mercadoIds : [];
    const foto: TipoFoto = row.foto === 'comunidade' ? 'comunidade' : 'ia';
    const fonte = (row.fonte === 'Instagram' || row.fonte === 'Site' || row.fonte === 'Comunidade'
      ? row.fonte
      : 'Site') as Fonte;
    const ilust = inferirCategoriaIlustracao(row.nome, row.marca);
    const arte = ilust.confiante ? ilust.arte : 'produto';
    const imagemLoja = urlImagemOpcional(row.imagemLojaUrl) ?? urlImagemOpcional(row.imagemUrl);
    for (const mercadoId of ids) {
      out.push({
        id: `${row.id}__${mercadoId}`,
        mercadoId,
        nome: row.nome,
        preco: row.preco,
        precoDe: row.precoDe ?? undefined,
        mediaBairro: row.mediaBairro,
        categoria: row.categoria,
        foto,
        arte,
        marca: row.marca,
        unidade: row.unidade,
        imagemLojaUrl: imagemLoja,
        fonte,
        fonteUrl: row.fonteUrl,
        validade: row.validade,
        validadeInicio: row.validadeInicio,
        validadeFim: row.validadeFim,
        confirmacoes: row.confirmacoes ?? 0,
      });
    }
  }
  return out;
}

export function rotuloFonte(o: Pick<Oferta, 'fonte' | 'fonteUrl' | 'publicadoPelaLoja'>): string {
  if (o.publicadoPelaLoja) return 'Publicado pela loja';
  if (o.fonte === 'Comunidade') return 'Enviada por um vizinho';
  if (o.fonte === 'Instagram') return 'Fonte: Instagram da loja';
  return 'Fonte: site/encarte da loja';
}