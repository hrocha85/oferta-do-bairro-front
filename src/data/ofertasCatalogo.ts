import { campanhaDaFonte } from './campanhaOferta';
import { extrairTamanhoProduto } from './tamanhoProduto';
import { inferirCategoriaIlustracao } from './categoriaIlustracao';
import { isLojaHortifruti } from './lojaHortifruti';
import { formatarHoraSP, hojeIsoSP, isoInstantParaDiaSP, isoParaDdMm } from './tempoSP';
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
  /** Nome da promoção publicado pela loja. Preço de clube é campo separado. */
  campanha?: string | null;
  validade?: string;
  validadeInicio?: string;
  validadeFim?: string;
  precoClube?: number | null;
  exigeClube?: string;
  cashbackClube?: number | null;
  lojaOnline?: boolean;
  confirmacoes?: number;
  unidade?: string;
  /** Tamanho já calculado pela coleta; quando falta, o app lê do nome/embalagem. */
  tamanho?: string | null;
  marca?: string;
  observacao?: string;
  imagemUrl?: string;
  imagemLojaUrl?: string;
  coletadoEm?: string;
}

export type CamposValidade = Pick<
  Oferta,
  'validade' | 'validadeInicio' | 'validadeFim' | 'coletadoEm' | 'emRevisao' | 'validadeEnquantoEstoque' | 'mercadoId'
>;

export function dataColetaIso(o: Pick<Oferta, 'coletadoEm'>): string | undefined {
  return o.coletadoEm ? isoInstantParaDiaSP(o.coletadoEm) : undefined;
}

/** Preenche validade com o dia da coleta em lojas hortifruti quando a data não veio no dado. */
export function normalizarValidadeOferta(o: Oferta, loja?: { id?: string; rede?: string; nome?: string; nomeCurto?: string } | null): Oferta {
  const horti = isLojaHortifruti(loja) || isLojaHortifruti({ id: o.mercadoId });
  if (!horti) return o;
  if (o.validadeFim) return { ...o, validadeEnquantoEstoque: true };
  const dia = dataColetaIso(o);
  if (!dia) return { ...o, validadeEnquantoEstoque: true };
  return {
    ...o,
    validadeFim: dia,
    validadeInicio: o.validadeInicio ?? dia,
    validade: o.validade ?? isoParaDdMm(dia),
    validadeEnquantoEstoque: true,
  };
}

export function ofertaFutura(o: Pick<Oferta, 'validadeInicio' | 'emRevisao'>): boolean {
  if (o.emRevisao) return false;
  const hoje = hojeIsoSP();
  return !!o.validadeInicio && o.validadeInicio > hoje;
}

export function ofertaDesatualizada(o: Pick<Oferta, 'validadeFim' | 'emRevisao'>): boolean {
  if (o.emRevisao) return false;
  const hoje = hojeIsoSP();
  return !!o.validadeFim && o.validadeFim < hoje;
}

/** Visível no catálogo: esconde só revisão e ofertas que ainda não começaram. Vencidas permanecem. */
export function ofertaVisivelNoCatalogo(o: Pick<Oferta, 'validadeInicio' | 'validadeFim' | 'emRevisao'>): boolean {
  if (o.emRevisao) return false;
  if (ofertaFutura(o)) return false;
  return true;
}

export function ofertaVigente(o: Pick<Oferta, 'validadeInicio' | 'validadeFim' | 'emRevisao'>): boolean {
  if (o.emRevisao) return false;
  const hoje = hojeIsoSP();
  if (o.validadeInicio && o.validadeInicio > hoje) return false;
  if (o.validadeFim && o.validadeFim < hoje) return false;
  return true;
}

export function rotuloValidade(
  o: Pick<Oferta, 'validade' | 'validadeInicio' | 'validadeFim' | 'validadeEnquantoEstoque'>,
  opts?: { hortifruti?: boolean },
): string {
  const hoje = hojeIsoSP();
  const horti = !!(opts?.hortifruti || o.validadeEnquantoEstoque);
  const estoque = horti ? ' · enquanto durarem os estoques' : '';
  if (ofertaDesatualizada(o)) return 'Preço desatualizado';
  if (o.validadeFim === hoje) return `Só hoje${estoque}`;
  if (o.validadeFim) {
    if (horti && o.validadeInicio && o.validadeInicio === o.validadeFim) {
      return `Válida em ${isoParaDdMm(o.validadeFim)}${estoque}`;
    }
    return `Válida até ${isoParaDdMm(o.validadeFim)}${estoque}`;
  }
  if (o.validade) return `Válida até ${o.validade}${estoque}`;
  return horti ? `Só hoje${estoque}` : 'Atualizado hoje';
}

export function rotuloColetadoEm(
  o: Pick<Oferta, 'coletadoEm'>,
  opts?: { compacto?: boolean },
): string | null {
  const dia = dataColetaIso(o);
  if (!dia) return null;
  const data = isoParaDdMm(dia);
  if (opts?.compacto) return `Coletado em ${data}`;
  const hora = o.coletadoEm ? formatarHoraSP(o.coletadoEm) : undefined;
  return hora ? `Coletado em ${data} às ${hora}` : `Coletado em ${data}`;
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

export function expandirOfertas(
  compactas: OfertaCompactaJson[],
  lojas: Pick<LojaJson, 'id' | 'rede' | 'nome' | 'nomeCurto'>[] = [],
): Oferta[] {
  const porId = new Map(lojas.map((l) => [l.id, l]));
  const out: Oferta[] = [];
  for (const row of compactas) {
    const ids = row.mercadoIds?.length ? row.mercadoIds : [];
    const foto: TipoFoto = row.foto === 'comunidade' ? 'comunidade' : 'ia';
    const fonte = (row.fonte === 'Instagram' || row.fonte === 'Site' || row.fonte === 'Comunidade'
      ? row.fonte
      : 'Site') as Fonte;
    const ilust = inferirCategoriaIlustracao(row.nome, row.marca);
    const arte = ilust.confiante ? ilust.arte : 'produto';
    const tamanho = extrairTamanhoProduto(row.nome, row.unidade)?.texto;
    const imagemLoja = urlImagemOpcional(row.imagemLojaUrl) ?? urlImagemOpcional(row.imagemUrl);
    for (const mercadoId of ids) {
      const oferta: Oferta = {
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
        tamanho: row.tamanho?.trim() || tamanho,
        imagemLojaUrl: imagemLoja,
        fonte,
        fonteUrl: row.fonteUrl,
        campanha: campanhaDaFonte(row),
        validade: row.validade,
        validadeInicio: row.validadeInicio,
        validadeFim: row.validadeFim,
        coletadoEm: row.coletadoEm,
        precoClube: row.precoClube ?? undefined,
        exigeClube: row.exigeClube,
        cashbackClube: row.cashbackClube ?? undefined,
        lojaOnline: row.lojaOnline || undefined,
        confirmacoes: row.confirmacoes ?? 0,
      };
      out.push(normalizarValidadeOferta(oferta, porId.get(mercadoId) ?? { id: mercadoId }));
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