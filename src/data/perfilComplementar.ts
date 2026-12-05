import type { AuthUser } from '../auth/AuthContext';
import type { PerfilComplementar } from './types';

export function perfilComplementarVazio(): PerfilComplementar {
  return { telefone: '', relacaoComLoja: '' };
}

export function normalizarPerfilComplementar(p?: Partial<PerfilComplementar> | null): PerfilComplementar {
  if (!p) return perfilComplementarVazio();
  return {
    telefone: typeof p.telefone === 'string' ? p.telefone : '',
    bairroPerfil: p.bairroPerfil,
    fotoPerfil: p.fotoPerfil,
    dataNascimento: p.dataNascimento,
    relacaoComLoja: p.relacaoComLoja ?? '',
  };
}

/** Cadastro mínimo: nome, e-mail e telefone (foco no cliente). */
export function perfilCadastroCompleto(user: AuthUser | null, p: PerfilComplementar | undefined): boolean {
  if (!user?.nome?.trim() || !user.email?.trim()) return false;
  return (p?.telefone?.replace(/\D/g, '') ?? '').length >= 10;
}

export function camposCadastroIncompletos(user: AuthUser | null, p: PerfilComplementar | undefined): string[] {
  const faltando: string[] = [];
  if (!user) faltando.push('entrar na conta');
  if (!user?.nome?.trim()) faltando.push('nome');
  if (!user?.email?.trim()) faltando.push('e-mail');
  if ((p?.telefone?.replace(/\D/g, '') ?? '').length < 10) faltando.push('telefone/WhatsApp');
  return faltando;
}

/** @deprecated alias interno — mesmo critério do cadastro mínimo. */
export const perfilCompletoParaLoja = perfilCadastroCompleto;
export const camposPerfilIncompletos = camposCadastroIncompletos;