/**
 * Camada de dados isolada. Hoje lê JSON local (mock); para ligar numa API,
 * crie outra classe que implemente `CatalogoRepository` / `EstadoRepository`
 * (ex.: fetch('/api/ofertas')) e troque as instâncias exportadas no fim do arquivo.
 */
import { normalizarPerfilComplementar, perfilComplementarVazio } from './perfilComplementar';
import type { Avaliacao, Colaborador, Comentario, Conquista, EstadoUsuario, Mercado, Nivel, Oferta, Usuario } from './types';
import mercados from './mock/mercados.json';
import ofertas from './mock/ofertas.json';
import comunidade from './mock/comunidade.json';
import gamificacao from './mock/gamificacao.json';
import usuario from './mock/usuario.json';
import colaboradores from './mock/colaboradores.json';
import { apiAtiva, carregarCatalogoApi } from './api';
import { carregarDadosPublicos } from './dadosPublicos';

export interface Catalogo {
  mercados: Mercado[];
  ofertas: Oferta[];
  colaboradores: Colaborador[];
  comentarios: Comentario[];
  avaliacoes: Avaliacao[];
  niveis: Nivel[];
  conquistas: Conquista[];
  pontos: typeof gamificacao.pontos;
  usuario: Usuario;
}

export interface CatalogoRepository { carregar(): Promise<Catalogo> }
export interface EstadoRepository { carregar(): EstadoUsuario; salvar(e: EstadoUsuario): void; limpar(): void }

class CatalogoMock implements CatalogoRepository {
  async carregar(): Promise<Catalogo> {
    return {
      mercados: mercados as Mercado[],
      ofertas: ofertas as Oferta[],
      colaboradores: colaboradores as Colaborador[],
      comentarios: comunidade.comentarios as Comentario[],
      avaliacoes: comunidade.avaliacoes,
      niveis: gamificacao.niveis as Nivel[],
      conquistas: gamificacao.conquistas as Conquista[],
      pontos: gamificacao.pontos,
      usuario: usuario.usuario as Usuario,
    };
  }
}

/** Catálogo real em `/public/dados` quando a API está offline; cai no mock se o fetch falhar. */
class CatalogoEstatico implements CatalogoRepository {
  private readonly fallback = new CatalogoMock();

  async carregar(): Promise<Catalogo> {
    try {
      const [base, externos] = await Promise.all([this.fallback.carregar(), carregarDadosPublicos()]);
      return {
        ...base,
        mercados: externos.mercados,
        ofertas: externos.ofertas,
      };
    } catch (err) {
      console.warn('[oferta-do-bairro] Dados públicos indisponíveis, usando mocks.', err);
      return this.fallback.carregar();
    }
  }
}

const CHAVE = 'oferta-do-bairro:estado:v1';

export function estadoInicial(): EstadoUsuario {
  return {
    versao: 1,
    onboardingFeito: false,
    bairro: '',
    favoritos: ['boa-vizinhanca', 'pe-de-fruta'],
    joinhas: { 'arroz-bv': true },
    reportes: {},
    ofertasSeguidas: [],
    mercadosSeguidos: [],
    pontos: usuario.usuario.pontosIniciais,
    atividades: usuario.atividades as EstadoUsuario['atividades'],
    lista: usuario.lista,
    visaoLista: 'mercado',
    comentarios: [],
    contribuicoes: [],
    mercadosAdicionados: [],
    postagemAnonimaPadrao: false,
    colaboradoresSeguidos: [],
    perfilComplementar: perfilComplementarVazio(),
    mercadosPatch: {},
    solicitacoesVerificacao: [],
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

/** Catálogo vindo da API; se ela estiver fora do ar, cai no mock local para o app continuar funcionando. */
class CatalogoApi implements CatalogoRepository {
  private readonly fallback = new CatalogoMock();
  async carregar(): Promise<Catalogo> {
    try {
      const dados = await carregarCatalogoApi();
      return {
        ...dados,
        colaboradores: Array.isArray(dados.colaboradores) ? dados.colaboradores : (colaboradores as Colaborador[]),
      };
    } catch (err) {
      console.warn('[oferta-do-bairro] API indisponível, usando dados locais.', err);
      return this.fallback.carregar();
    }
  }
}

export const catalogoRepo: CatalogoRepository = apiAtiva ? new CatalogoApi() : new CatalogoEstatico();
export const estadoRepo: EstadoRepository = new EstadoLocalStorage();
