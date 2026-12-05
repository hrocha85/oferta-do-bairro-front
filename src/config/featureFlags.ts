/**
 * Feature flags tipadas do Oferta do Bairro.
 * Este arquivo estático é o FALLBACK; `loadFeatureFlags` (featureFlagsLoader.ts)
 * pode sobrescrever tudo com o que vier da API.
 */
export type UserLevel = 'visitante' | 'cadastrado' | 'colaborador' | 'moderador' | 'admin';

export type Permission =
  | 'verOfertas'
  | 'verDetalhe'
  | 'salvarLista'
  | 'postarOferta'
  | 'adicionarLoja'
  | 'moderar'
  | 'gerenciarFlags';

export interface Location {
  nome: string;
  uf: string;
  /** Código IBGE do município (7 dígitos). */
  ibge: string;
  enabled: boolean;
}

export interface FeatureFlags {
  locations: Location[];
  permissions: Record<UserLevel, Record<Permission, boolean>>;
  /** Permite escolher publicar oferta como anônimo ("Colaborador anônimo" publicamente). */
  postagemAnonima: boolean;
  /** Permite seguir colaboradores públicos e acessar a aba/seção "Seguindo". */
  seguirColaboradores: boolean;
  /** Exibe o selo "Verificado" em perfis e ofertas públicas de usuários nível colaborador. */
  seloVerificado: boolean;
  /** Mínimo de ofertas aprovadas sem rejeições recentes para virar colaborador automaticamente. */
  ofertasParaColaborador: number;
}

export const USER_LEVELS: UserLevel[] = ['visitante', 'cadastrado', 'colaborador', 'moderador', 'admin'];
export const PERMISSIONS: Permission[] = [
  'verOfertas', 'verDetalhe', 'salvarLista', 'postarOferta', 'adicionarLoja', 'moderar', 'gerenciarFlags',
];

const p = (...on: Permission[]): Record<Permission, boolean> =>
  Object.fromEntries(PERMISSIONS.map((k) => [k, on.includes(k)])) as Record<Permission, boolean>;

const base: Permission[] = ['verOfertas', 'verDetalhe', 'salvarLista', 'postarOferta', 'adicionarLoja'];

export const STATIC_FLAGS: FeatureFlags = {
  locations: [
    { nome: 'Santos', uf: 'SP', ibge: '3548500', enabled: true },
    { nome: 'São Vicente', uf: 'SP', ibge: '3551009', enabled: true },
    // Para liberar uma cidade, troque enabled para true (ou ligue pela API).
    { nome: 'Guarujá', uf: 'SP', ibge: '3518701', enabled: false },
    { nome: 'Praia Grande', uf: 'SP', ibge: '3541000', enabled: false },
  ],
  permissions: {
    visitante: p('verOfertas'),
    cadastrado: p(...base),
    colaborador: p(...base),
    moderador: p(...base, 'moderar'),
    admin: p(...base, 'moderar', 'gerenciarFlags'),
  },
  postagemAnonima: true,
  seguirColaboradores: true,
  seloVerificado: true,
  ofertasParaColaborador: 10,
};

/** Cidade padrão quando `cidadeIbge` não veio no cadastro da loja. */
export const IBGE_PADRAO = '3548500';

export const cidadesAtivas = (f: FeatureFlags): Location[] => f.locations.filter((l) => l.enabled);
export const cidadeAtiva = (f: FeatureFlags, ibge?: string): boolean =>
  cidadesAtivas(f).some((l) => l.ibge === (ibge ?? IBGE_PADRAO));
export const temPermissao = (f: FeatureFlags, nivel: UserLevel, perm: Permission): boolean =>
  !!f.permissions[nivel]?.[perm];

/**
 * Regra de promoção a colaborador:
 * - já tem nível 'colaborador' ou promoção manual por moderador, OU
 * - atingiu `ofertasParaColaborador` (padrão 10) ofertas aprovadas sem rejeições recentes.
 */
export const ehColaborador = (
  f: FeatureFlags,
  dados: { nivel?: UserLevel; ofertasAprovadas?: number; rejeicoesRecentes?: number; verificadoManual?: boolean },
): boolean => {
  if (dados.nivel === 'colaborador' || dados.verificadoManual) return true;
  const aprovadas = dados.ofertasAprovadas ?? 0;
  const rejeicoes = dados.rejeicoesRecentes ?? 0;
  return aprovadas >= f.ofertasParaColaborador && rejeicoes === 0;
};

/** Exibe selo "Verificado" apenas quando a flag está ativa e o usuário é colaborador. */
export const temSeloVerificado = (
  f: FeatureFlags,
  dados: { nivel?: UserLevel; ofertasAprovadas?: number; rejeicoesRecentes?: number; verificadoManual?: boolean },
): boolean => f.seloVerificado && ehColaborador(f, dados);
