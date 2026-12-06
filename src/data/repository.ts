/**
 * Camada de dados isolada. Catálogo vem de `/public/dados` ou da API;
 * gamificação (níveis, pontos) é configuração fixa do app, não dados de lojas.
 */
import { normalizarPerfilComplementar, perfilComplementarVazio } from './perfilComplementar';
import type { Avaliacao, Colaborador, Comentario, Conquista, EstadoUsuario, Mercado, Nivel, Oferta, Usuario } from './types';
import gamificacao from './gamificacaoPadrao.json';
import { apiCatalogoAtiva, carregarCatalogoApi } from './api';
import { buscarContextoImagemPublico, buscarDadosPublicos, contextoImagemPublicoVazio, type OpcoesBuscaDadosPublicos } from './dadosPublicos';
import type { ImagemProdutoExterna, ManifestIaImagens, TiposIlustracaoCatalogo } from './imagemOferta';

export interface Catalogo {
  mercados: Mercado[];
  ofertas: Oferta[];
  imagensProduto: Record<string, ImagemProdutoExterna>;
  tiposIlustracao: TiposIlustracaoCatalogo;
  manifestIa: ManifestIaImagens;
  colaboradores: Colaborador[];
  comentarios: Comentario[];
  avaliacoes: Avaliacao[];
  niveis: Nivel[];
  conquistas: Conquista[];
  pontos: typeof gamificacao.pontos;
  usuario: Usuario;
}

export interface CatalogoRepository { carregar(opcoes?: OpcoesBuscaDadosPublicos): Promise<Catalogo> }
export interface EstadoRepository { carregar(): EstadoUsuario; salvar(e: EstadoUsuario): void; limpar(): void }

const USUARIO_VISITANTE: Usuario = {
  nome: 'Visitante',
  genero: 'f',
  pontosIniciais: 0,
  conquistas: [],
};

function metadadosGamificacao(): Pick<Catalogo, 'colaboradores' | 'comentarios' | 'avaliacoes' | 'niveis' | 'conquistas' | 'pontos' | 'usuario'> {
  return {
    colaboradores: [],
    comentarios: [],
    avaliacoes: [],
    niveis: gamificacao.niveis as Nivel[],
    conquistas: gamificacao.conquistas as Conquista[],
    pontos: gamificacao.pontos,
    usuario: USUARIO_VISITANTE,
  };
}

/** Catálogo real em `/public/dados` (sem fallback para dados fictícios). */
export class CatalogoEstatico implements CatalogoRepository {
  async carregar(opcoes?: OpcoesBuscaDadosPublicos): Promise<Catalogo> {
    const externos = await buscarDadosPublicos(opcoes);
    return {
      ...metadadosGamificacao(),
      mercados: externos.mercados,
      ofertas: externos.ofertas,
      imagensProduto: externos.imagensProduto,
      tiposIlustracao: externos.tiposIlustracao,
      manifestIa: externos.manifestIa,
    };
  }
}

const CHAVE = 'oferta-do-bairro:estado:v1';

export function estadoInicial(): EstadoUsuario {
  return {
    versao: 1,
    onboardingFeito: false,
    bairro: '',
    favoritos: [],
    joinhas: {},
    reportes: {},
    ofertasSeguidas: [],
    mercadosSeguidos: [],
    pontos: 0,
    atividades: [],
    lista: [],
    visaoLista: 'mercado',
    comentarios: [],
    contribuicoes: [],
    mercadosAdicionados: [],
    postagemAnonimaPadrao: false,
    colaboradoresSeguidos: [],
    perfilComplementar: perfilComplementarVazio(),
    mercadosPatch: {},
    solicitacoesVerificacao: [],
    ofertasOcultas: [],
  };
}

class EstadoLocalStorage implements EstadoRepository {
  carregar(): EstadoUsuario {
    try {
      const raw = localStorage.getItem(CHAVE);
      if (raw) {
        const e = JSON.parse(raw) as EstadoUsuario;
        if (e.versao === 1) {
          return {
            ...estadoInicial(),
            ...e,
            perfilComplementar: normalizarPerfilComplementar(e.perfilComplementar),
          };
        }
      }
    } catch { /* estado corrompido: recomeça */ }
    return estadoInicial();
  }
  salvar(e: EstadoUsuario) {
    try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch { /* cota cheia */ }
  }
  limpar() { localStorage.removeItem(CHAVE); }
}

/** Catálogo vindo da API; se falhar, tenta os JSON em `/public/dados`. */
class CatalogoApi implements CatalogoRepository {
  private readonly estatico = new CatalogoEstatico();

  async carregar(_opcoes?: OpcoesBuscaDadosPublicos): Promise<Catalogo> {
    try {
      const [dados, ctxImg] = await Promise.all([
        carregarCatalogoApi(),
        buscarContextoImagemPublico().catch(() => contextoImagemPublicoVazio()),
      ]);
      const base = metadadosGamificacao();
      const tiposApi = dados.tiposIlustracao;
      const manifestApi = dados.manifestIa;
      return {
        ...base,
        ...dados,
        mercados: dados.mercados ?? [],
        ofertas: dados.ofertas ?? [],
        imagensProduto: { ...ctxImg.imagensProduto, ...(dados.imagensProduto ?? {}) },
        tiposIlustracao: tiposApi?.porChave && Object.keys(tiposApi.porChave).length
          ? tiposApi
          : ctxImg.tiposIlustracao,
        manifestIa: manifestApi?.slugs?.length ? manifestApi : ctxImg.manifestIa,
        colaboradores: Array.isArray(dados.colaboradores) ? dados.colaboradores : [],
        comentarios: Array.isArray(dados.comentarios) ? dados.comentarios : [],
        avaliacoes: Array.isArray(dados.avaliacoes) ? dados.avaliacoes : [],
        niveis: (dados.niveis?.length ? dados.niveis : base.niveis) as Nivel[],
        conquistas: (dados.conquistas?.length ? dados.conquistas : base.conquistas) as Conquista[],
        pontos: dados.pontos ?? base.pontos,
        usuario: dados.usuario ?? base.usuario,
      };
    } catch (err) {
      console.warn('[oferta-do-bairro] API indisponível, usando dados públicos.', err);
      return this.estatico.carregar();
    }
  }
}

export const catalogoRepo: CatalogoRepository = apiCatalogoAtiva ? new CatalogoApi() : new CatalogoEstatico();
export const estadoRepo: EstadoRepository = new EstadoLocalStorage();