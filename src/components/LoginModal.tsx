import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/AuthContext';
import { useApp } from '../data/store';
import { c } from '../theme';
import { Icon } from './ui';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      width?: number;
      locale?: string;
    },
  ) => void;
  prompt: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Falha ao carregar Google Identity Services')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Falha ao carregar Google Identity Services'));
    document.head.appendChild(script);
  });
}

function GoogleLogo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.1C6.23 6.87 8.88 4.76 12 4.76z"
      />
    </svg>
  );
}

export function LoginModal({
  open,
  reason,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}) {
  const { avisar } = useApp();
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();

  const [mostrarAvisoConfig, setMostrarAvisoConfig] = useState(false);
  const [gsiPronto, setGsiPronto] = useState(false);
  const [gsiErro, setGsiErro] = useState('');
  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState('');
  const gsiContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setMostrarAvisoConfig(false);
      setGsiErro('');
      setErroEmail('');
      return;
    }
    if (!googleClientId) {
      setGsiPronto(false);
      return;
    }

    let cancelado = false;
    loadGoogleIdentityScript()
      .then(() => {
        if (cancelado || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            const payload = response.credential ? decodeJwtPayload(response.credential) : null;
            const userEmail = typeof payload?.email === 'string' ? payload.email : '';
            const userName =
              typeof payload?.name === 'string' && payload.name.trim()
                ? payload.name.trim()
                : userEmail.split('@')[0] || 'Vizinho';
            const userPicture = typeof payload?.picture === 'string' ? payload.picture : undefined;

            if (!userEmail) {
              setGsiErro('Não foi possível ler os dados da sua conta Google. Tente novamente.');
              return;
            }
            avisar(`Bem-vindo(a), ${userName}!`);
            onAuthenticated({
              nome: userName,
              email: userEmail,
              foto: userPicture,
              provedor: 'google',
            });
          },
        });
        if (gsiContainerRef.current) {
          gsiContainerRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(gsiContainerRef.current, {
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
            width: Math.min(360, gsiContainerRef.current.offsetWidth || 320),
            locale: 'pt-BR',
          });
        }
        setGsiPronto(true);
      })
      .catch(() => {
        if (!cancelado) {
          setGsiPronto(false);
          setGsiErro('Não foi possível carregar o login com Google agora. Você pode entrar com e-mail abaixo.');
        }
      });

    return () => {
      cancelado = true;
    };
  }, [open, googleClientId, avisar, onAuthenticated]);

  const handleGoogleFallbackClick = () => {
    if (!googleClientId) {
      setMostrarAvisoConfig(true);
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      setGsiErro('O login com Google ainda está carregando. Tente novamente em instantes ou use e-mail.');
    }
  };

  const handleEmailSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    const emailLimpo = email.trim();
    if (!emailLimpo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      setErroEmail('Digite um e-mail válido.');
      return;
    }
    const nomeFinal = nome.trim() || emailLimpo.split('@')[0];
    setErroEmail('');
    avisar(`Bem-vindo(a), ${nomeFinal}!`);
    onAuthenticated({
      nome: nomeFinal,
      email: emailLimpo,
      provedor: 'email',
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="login-modal-title"
      slotProps={{
        paper: {
          sx: {
            borderRadius: '22px',
            p: { xs: 0.5, sm: 1 },
          },
        },
      }}
    >
      <DialogTitle
        id="login-modal-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1,
        }}
      >
        <span>Entrar no Oferta do Bairro</span>
        <IconButton onClick={onClose} aria-label="Fechar login" sx={{ color: c.cinza }}>
          <Icon name="x" size={22} />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: '4px !important' }}>
        <Typography sx={{ fontSize: 17, color: c.cinza, mb: 2 }}>
          {reason || 'Entre rapidinho para continuar e aproveitar todos os recursos da comunidade.'}
        </Typography>

        {/* Prioridade: Login social com Google */}
        {googleClientId ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            <Box
              ref={gsiContainerRef}
              sx={{
                width: '100%',
                display: gsiPronto ? 'flex' : 'none',
                justifyContent: 'center',
                minHeight: 48,
              }}
            />
            {!gsiPronto && (
              <Button
                fullWidth
                variant="outlined"
                onClick={handleGoogleFallbackClick}
                startIcon={<GoogleLogo />}
                sx={{
                  minHeight: 60,
                  fontSize: 19,
                  fontWeight: 700,
                  bgcolor: '#fff',
                  color: c.grafite,
                  border: `2px solid ${c.borda}`,
                  '&:hover': { bgcolor: c.azulClaro, borderColor: c.azul },
                }}
              >
                Entrar com Google
              </Button>
            )}
          </Box>
        ) : (
          <Box>
            <Button
              fullWidth
              variant="outlined"
              onClick={handleGoogleFallbackClick}
              startIcon={<GoogleLogo />}
              sx={{
                minHeight: 60,
                fontSize: 19,
                fontWeight: 700,
                bgcolor: '#fff',
                color: c.grafite,
                border: `2px solid ${c.borda}`,
                '&:hover': { bgcolor: c.azulClaro, borderColor: c.azul },
              }}
            >
              Entrar com Google
            </Button>
            <Alert
              severity={mostrarAvisoConfig ? 'warning' : 'info'}
              sx={{ mt: 1.25, borderRadius: '14px', fontSize: 15, alignItems: 'center' }}
            >
              Login em configuração — o acesso com Google será ativado em breve. Você já pode entrar com e-mail abaixo.
            </Alert>
          </Box>
        )}

        {gsiErro && (
          <Alert severity="warning" sx={{ mt: 1.25, borderRadius: '14px', fontSize: 15 }}>
            {gsiErro}
          </Alert>
        )}

        <Divider sx={{ my: 2.25, color: c.cinza, fontSize: 15 }}>ou</Divider>

        {/* Opção secundária: E-mail */}
        {!mostrarEmail ? (
          <Button
            fullWidth
            variant="outlined"
            size="compact"
            onClick={() => setMostrarEmail(true)}
            sx={{ fontSize: 17 }}
          >
            Entrar com e-mail
          </Button>
        ) : (
          <Box component="form" onSubmit={handleEmailSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TextField
              label="Seu e-mail"
              type="email"
              value={email}
              onChange={(ev) => {
                setEmail(ev.target.value);
                setErroEmail('');
              }}
              placeholder="voce@exemplo.com"
              error={!!erroEmail}
              helperText={erroEmail || undefined}
              required
              autoFocus
              fullWidth
            />
            <TextField
              label="Seu nome (opcional)"
              value={nome}
              onChange={(ev) => setNome(ev.target.value)}
              placeholder="Como os vizinhos te chamam"
              fullWidth
            />
            <Button type="submit" fullWidth size="compact" sx={{ mt: 0.5 }}>
              Continuar com e-mail
            </Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
