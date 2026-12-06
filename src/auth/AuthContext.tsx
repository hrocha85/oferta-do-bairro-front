import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LoginModal } from '../components/LoginModal';
import { limparSessao } from '../data/contaApi';

export interface AuthUser {
  nome: string;
  email: string;
  foto?: string;
  provedor: 'google' | 'email';
  /** Nível de acesso; ausente = 'cadastrado'. Virá da API. */
  nivel?: import('../config/featureFlags').UserLevel;
  /** Só para conta de e-mail: `false` mostra o aviso para confirmar o e-mail. Ausente = não precisa (Google). */
  emailVerificado?: boolean;
}

interface OpenLoginOptions {
  reason?: string;
  onSuccess?: (user: AuthUser) => void;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  modalOpen: boolean;
  openLoginModal: (options?: OpenLoginOptions) => void;
  closeLoginModal: () => void;
  requireAuth: (action: () => void, reason?: string) => void;
  loginWithUser: (user: AuthUser) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  logout: () => void;
}

const STORAGE_KEY = 'oferta-do-bairro:auth:v1';

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (typeof parsed.email === 'string' && parsed.email.trim() && typeof parsed.nome === 'string') {
      return {
        nome: parsed.nome,
        email: parsed.email,
        foto: typeof parsed.foto === 'string' ? parsed.foto : undefined,
        provedor: parsed.provedor === 'google' ? 'google' : 'email',
        nivel: parsed.nivel,
        ...(typeof parsed.emailVerificado === 'boolean' ? { emailVerificado: parsed.emailVerificado } : {}),
      };
    }
  } catch {
    // Sessão inválida no localStorage: ignora e começa deslogado.
  }
  return null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>(undefined);
  const pendingActionRef = useRef<((u: AuthUser) => void) | null>(null);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Cota do localStorage indisponível.
    }
  }, [user]);

  const openLoginModal = useCallback((options?: OpenLoginOptions) => {
    setReason(options?.reason);
    pendingActionRef.current = options?.onSuccess ?? null;
    setModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setModalOpen(false);
    setReason(undefined);
    pendingActionRef.current = null;
  }, []);

  const loginWithUser = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    setModalOpen(false);
    setReason(undefined);
    if (pending) {
      pending(nextUser);
    }
  }, []);

  const requireAuth = useCallback(
    (action: () => void, customReason?: string) => {
      if (user) {
        action();
        return;
      }
      openLoginModal({
        reason: customReason,
        onSuccess: () => action(),
      });
    },
    [user, openLoginModal],
  );

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      return { ...prev, ...patch };
    });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    limparSessao();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de storage.
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      modalOpen,
      openLoginModal,
      closeLoginModal,
      requireAuth,
      loginWithUser,
      updateUser,
      logout,
    }),
    [user, modalOpen, openLoginModal, closeLoginModal, requireAuth, loginWithUser, updateUser, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <LoginModal
        open={modalOpen}
        reason={reason}
        onClose={closeLoginModal}
        onAuthenticated={loginWithUser}
      />
    </AuthContext.Provider>
  );
}
