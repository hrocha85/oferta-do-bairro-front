import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { STATIC_FLAGS, temPermissao, type FeatureFlags, type Permission, type UserLevel } from './featureFlags';
import { loadFeatureFlags } from './featureFlagsLoader';

const Ctx = createContext<FeatureFlags>(STATIC_FLAGS);

/** Começa com o fallback estático e troca pelas flags da API quando chegarem. */
export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>(STATIC_FLAGS);
  useEffect(() => {
    let vivo = true;
    loadFeatureFlags().then((f) => vivo && setFlags(f));
    return () => { vivo = false; };
  }, []);
  return <Ctx.Provider value={flags}>{children}</Ctx.Provider>;
}

export const useFeatureFlags = (): FeatureFlags => useContext(Ctx);

/** Nível do usuário: visitante se deslogado, cadastrado se logado (ou user.nivel). */
export function useUserLevel(): UserLevel {
  const { user } = useAuth();
  return user ? (user.nivel ?? 'cadastrado') : 'visitante';
}

export function usePermission(perm: Permission): boolean {
  const flags = useFeatureFlags();
  return temPermissao(flags, useUserLevel(), perm);
}

/**
 * `can(perm)` e `guard(perm, acao, motivo)`: executa a ação se permitido;
 * visitante vai para o login; outros níveis recebem um aviso.
 */
export function usePermissions() {
  const flags = useFeatureFlags();
  const nivel = useUserLevel();
  const { requireAuth } = useAuth();
  const can = useCallback((perm: Permission) => temPermissao(flags, nivel, perm), [flags, nivel]);
  const guard = useCallback(
    (perm: Permission, acao: () => void, motivo?: string) => {
      if (temPermissao(flags, nivel, perm)) { acao(); return; }
      if (nivel === 'visitante') requireAuth(acao, motivo);
    },
    [flags, nivel, requireAuth],
  );
  return useMemo(() => ({ nivel, can, guard }), [nivel, can, guard]);
}
