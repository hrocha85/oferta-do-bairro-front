import type { ArtName } from '../art/art';
import type { UserLevel } from '../config/featureFlags';

export type Categoria = 'hortifruti' | 'acougue' | 'limpeza' | 'mercearia';
export type Fonte = 'Instagram' | 'Site' | 'Comunidade';
export type RelacaoComLoja = 'cliente' | 'funcionario' | 'dono';
/** ia = foto gerada por IA (selo "Imagem ilustrativa"); comunidade = enviada por usuário (selo "Foto da comunidade") */
export type TipoFoto = 'ia' | 'comunidade';

export interface Coords {
  lat: number;
  lng: number;
}

export interface Mercado {
  id: string;
  nome: string;          // "Mercadinho Boa Vizinhança"
  nomeCurto: string;     // "Boa Vizinhança"
  distanciaM: number;
  lat?: number;
  lng?: number;
  endereco: string;
  /** código IBGE do município; ausente = Santos */
  cidadeIbge?: string;
  abertoAgora: boolean;
  horario: string;       // "até 21h" / "fecha às 21h"
  arte?: ArtName;
  arteSemPlaca?: ArtName;
  pino?: { x: number; y: number; cor?: 'verde' };
  contato: { whatsapp?: string; telefone?: string; instagram?: string; site?: string };
  /** dados inventados: links de contato não abrem de verdade */
  ficticio: boolean;
  /** Loja com verificação aprovada (catálogo/API ou patch local). */
  verificada?: boolean;
  /** Logo enviado pelo responsável; exibido publicamente só com `verificada`. */
  logoUrl?: string;
  /** Nome da rede (ex.: Atacadão) para agrupar ofertas iguais entre unidades. */
  rede?: string;
}

export interface MercadoPatch {
  verificada?: boolean;
  logoUrl?: string;
}

export interface PerfilComplementar {
  telefone: string;
  /** Opcionais — “Editar perfil”. */
  bairroPerfil?: string;
  fotoPerfil?: string;
  dataNascimento?: string;
  relacaoComLoja?: RelacaoComLoja | '';
}

export interface SolicitacaoVerificacaoLoja {
  id: string;
  mercadoId: string;
  solicitanteId: string;
  logoUrlPendente: string;
  status: 'em_analise' | 'aprovada' | 'rejeitada';
  criadaEm: string;
}

export interface Oferta {
  id: string;
  mercadoId: string;
  nome: string;
  preco: number;
  /** Preço "de" do encarte, quando informado pela loja */
  precoDe?: number;
  mediaBairro: number;
  categoria: Categoria;
  foto: TipoFoto;
  arte?: ArtName;        // ilustração (IA ou comunidade de exemplo)
  /** oferta postada por usuário: fica em revisão até um moderador aprovar */
  emRevisao?: boolean;
  fotoUrl?: string;      // foto real enviada (dataURL ou URL da API)
  /** Foto do encarte/site da loja (não usa selo ilustrativo). */
  imagemLojaUrl?: string;
  marca?: string;
  unidade?: string;
  /** Tamanho do produto lido do nome ou da embalagem: "200 ml", "500 g", "12 rolos", "por kg". */
  tamanho?: string;
  fonte: Fonte;
  fonteUrl?: string;
  /** Nome da promoção publicado pela loja. Preço de clube é campo separado. */
  campanha?: string;
  validade?: string;     // "30/11"
  validadeInicio?: string; // YYYY-MM-DD
  validadeFim?: string;    // YYYY-MM-DD
  /** Instante da coleta (ISO). */
  coletadoEm?: string;
  /** Loja hortifruti: preço do dia / enquanto durarem os estoques. */
  validadeEnquantoEstoque?: boolean;
  /** Preço válido só para quem é do clube de fidelidade da loja. */
  precoClube?: number;
  /** Nome do clube exigido (ex.: "Clube Daré"). */
  exigeClube?: string;
  /** Cashback em reais oferecido pelo clube, quando não há preço de gôndola exclusivo. */
  cashbackClube?: number;
  /** Preço da loja virtual, válido só para compra no site. */
  lojaOnline?: boolean;
  confirmacoes: number;
  destaque?: boolean;
  criadaPeloUsuario?: boolean;
  /** ID interno do autor (sempre guardado para moderação, inclusive em ofertas anônimas). */
  autorId?: string;
  /** Oferta anônima: exibe "Colaborador anônimo" publicamente e nunca entra em feeds de seguidos. */
  anonima?: boolean;
  /** Publicada por funcionário ou responsável da loja (rótulo "Publicado pela loja"). */
  publicadoPelaLoja?: boolean;
  relacaoComLoja?: RelacaoComLoja;
}

export interface Colaborador {
  id: string;
  nome: string;
  foto?: string;
  avatarArte?: ArtName;
  bairro?: string;
  nivel: UserLevel;
  ofertasAprovadas: number;
  rejeicoesRecentes: number;
  /** Promovido manualmente por moderador para nível colaborador. */
  verificadoManual?: boolean;
  seguidores: number;
}

export interface Avaliacao { id: string; mercadoId: string; autor: string; nota: number; texto: string; quando: string }
export interface Comentario { id: string; ofertaId: string; autor: string; texto: string; quando: string; foto?: ArtName }

export interface Nivel { id: 'n1' | 'n2' | 'n3' | 'n4' | 'n5'; nome: string; feminino: string; masculino: string; min: number; max: number | null }
export interface Conquista { id: 'b_star' | 'b_eye' | 'b_sun' | 'b_radar' | 'b_box'; nome: string; regra: string }

export interface Usuario { nome: string; genero: 'f' | 'm'; pontosIniciais: number; conquistas: Conquista['id'][] }

export interface Atividade { id: string; tipo: 'foto' | 'joinha' | 'reporte' | 'comentario' | 'oferta'; titulo: string; detalhe: string; pontos: number; quando: string; pendente?: boolean }
export interface ItemLista { id: string; texto: string; feito: boolean; quantidade?: number }

export type MotivoReporte = 'acabou' | 'divergente' | 'outro';

export interface ReporteOferta {
  motivo: MotivoReporte;
  texto?: string;
  precoVisto?: string;
}

/** Estado do usuário salvo localmente (localStorage) */
export interface EstadoUsuario {
  versao: 1;
  onboardingFeito: boolean;
  bairro: string;
  favoritos: string[];
  joinhas: Record<string, true>;
  reportes: Record<string, MotivoReporte | ReporteOferta>;
  ofertasSeguidas: string[];
  mercadosSeguidos: string[];
  pontos: number;
  atividades: Atividade[];
  lista: ItemLista[];
  visaoLista: 'item' | 'mercado';
  /** Unidade preferida por rede (chave = rede ou nomeCurto) na visão por mercado da lista. */
  listaUnidadePorRede?: Record<string, string>;
  comentarios: Comentario[];
  contribuicoes: Oferta[];
  mercadosAdicionados?: Mercado[];
  /** Escolha padrão do usuário ao postar ofertas (true = anônimo; false = com perfil). */
  postagemAnonimaPadrao?: boolean;
  /** IDs de colaboradores públicos seguidos pelo usuário. */
  colaboradoresSeguidos?: string[];
  /** Dados extras para participação oficial da loja (offline até a API de perfil). */
  perfilComplementar?: PerfilComplementar;
  /** Overrides de verificação/logo por loja (mock + aprovações locais de protótipo). */
  mercadosPatch?: Record<string, MercadoPatch>;
  solicitacoesVerificacao?: SolicitacaoVerificacaoLoja[];
  /** Versão dos termos aceita neste aparelho (LGPD). */
  termosAceitosVersao?: string;
  /** IDs de ofertas ocultadas pelo usuário no feed. */
  ofertasOcultas?: string[];
}
