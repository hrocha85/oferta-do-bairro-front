import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogContent,
  Divider,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import { entrarComGoogleApi } from '../data/contaApi';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { AuthUser } from '../auth/AuthContext';
import { normalizarPerfilComplementar } from '../data/perfilComplementar';
import { useApp } from '../data/store';
import { c, fonts, sh } from '../theme';
import { Icon, LogoBadge } from './ui';
import { CampoTelefone } from './CampoTelefone';
import { erroTelefone as validarTelefone, telefoneParaSalvar } from '../utils/telefone';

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
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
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
  const { avisar, set } = useApp();
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();

  const [mostrarAvisoConfig, setMostrarAvisoConfig] = useState(false);
  const [gsiPronto, setGsiPronto] = useState(false);
  const [gsiErro, setGsiErro] = useState('');
  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [erroEmail, setErroEmail] = useState('');
  const [erroTelefone, setErroTelefone] = useState('');
  const [aguardandoTelefone, setAguardandoTelefone] = useState<AuthUser | null>(null);
  const gsiContainerRef = useRef<HTMLDivElement>(null);

  const finalizarLogin = (authUser: AuthUser, tel: string) => {
    const telLimpo = telefoneParaSalvar(tel);
    set((s) => ({
      ...s,
      perfilComplementar: {
        ...normalizarPerfilComplementar(s.perfilComplementar),
        telefone: telLimpo,
      },
    }));
    avisar(`Bem-vindo(a), ${authUser.nome}!`);
    onAuthenticated(authUser);
    setAguardandoTelefone(null);
    setTelefone('');
    setMostrarEmail(false);
  };

  useEffect(() => {
    if (!open) {
      setMostrarAvisoConfig(false);
      setGsiErro('');
      setErroEmail('');
      setErroTelefone('');
      setMostrarEmail(false);
      setAguardandoTelefone(null);
      setTelefone('');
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
            // valida o token no servidor e abre a sessão da conta (lista, salvos etc. passam a sincronizar)
            if (response.credential) void entrarComGoogleApi(response.credential);
            setAguardandoTelefone({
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
            shape: 'pill',
            width: Math.min(340, gsiContainerRef.current.offsetWidth || 300),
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
  }, [open, googleClientId]);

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
    const nomeFinal = nome.trim();
    const tel = telefone.trim();
    const erroTel = validarTelefone(telefone);
    if (!nomeFinal || nomeFinal.length < 2) {
      setErroEmail('Informe seu nome.');
      return;
    }
    if (!emailLimpo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      setErroEmail('Digite um e-mail válido.');
      return;
    }
    if (erroTel) {
      setErroTelefone(erroTel);
      return;
    }
    setErroEmail('');
    setErroTelefone('');
    finalizarLogin(
      {
        nome: nomeFinal,
        email: emailLimpo,
        provedor: 'email',
      },
      tel,
    );
  };

  const handleTelefoneGoogleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!aguardandoTelefone) return;
    const tel = telefone.trim();
    const erroTel = validarTelefone(telefone);
    if (erroTel) {
      setErroTelefone(erroTel);
      return;
    }
    setErroTelefone('');
    finalizarLogin(aguardandoTelefone, tel);
  };

  const gbtnSx = {
    mt: '18px',
    width: '100%',
    minHeight: 52,
    borderRadius: '26px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    fontFamily: fonts.body,
    fontWeight: 700,
    fontSize: 16,
    color: '#3c4043',
    background: 'linear-gradient(180deg, #fff, #f4f4f2)',
    border: '1px solid #dadce0',
    boxShadow: '0 1px 0 #fff inset, 0 2px 0 rgba(60,64,67,.15), 0 6px 10px rgba(60,64,67,.15)',
    transition: 'transform .08s, box-shadow .08s',
    '&:hover': {
      background: 'linear-gradient(180deg, #fff, #f8f8f6)',
    },
    '&:active': {
      transform: 'translateY(3px)',
      boxShadow: sh.pressed,
    },
  } as const;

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
            position: 'relative',
            borderRadius: '24px',
            p: '26px 22px 20px',
            textAlign: 'center',
            background: 'linear-gradient(180deg, #fffefa, #f6f1e2)',
            boxShadow: `inset 0 2px 0 #fff, inset 0 0 0 1px rgba(255,255,255,.6), 0 0 0 1px rgba(13,42,92,.25), ${sh.float}`,
          },
        },
      }}
    >
      <IconButton
        onClick={onClose}
        aria-label="Fechar login"
        sx={{
          position: 'absolute',
          right: 12,
          top: 12,
          width: 44,
          height: 44,
          borderRadius: '50%',
          color: c.navy,
          background: 'linear-gradient(180deg, #ffffff, #f0ecdf)',
          boxShadow: sh.raised,
          '&:active': {
            transform: 'translateY(3px)',
            boxShadow: sh.pressed,
          },
        }}
      >
        <Icon name="x" size={18} color={c.navy} />
      </IconButton>

      <DialogContent sx={{ p: 0, overflow: 'visible' }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: '12px' }}>
          <LogoBadge size={64} fontSize={24} />
        </Box>

        <Typography
          id="login-modal-title"
          component="h2"
          sx={{
            fontFamily: fonts.title,
            fontWeight: 800,
            fontSize: 23,
            lineHeight: 1.05,
            color: c.navy,
            textShadow: '0 1px 0 #fff',
          }}
        >
          {aguardandoTelefone ? 'Seu telefone' : 'Entre para salvar sua lista'}
        </Typography>

        <Typography sx={{ fontSize: 14.5, color: '#4a5570', mt: '8px', lineHeight: 1.35, fontWeight: 700 }}>
          {aguardandoTelefone
            ? `Quase lá, ${aguardandoTelefone.nome}! Informe um telefone ou WhatsApp para contato.`
            : (reason || 'Guarde suas ofertas e confirme preços com os vizinhos.')}
        </Typography>

        {aguardandoTelefone ? (
          <Box component="form" onSubmit={handleTelefoneGoogleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, textAlign: 'left', mt: 2 }}>
            <CampoTelefone label="Telefone / WhatsApp" value={telefone} onValueChange={(v) => { setTelefone(v); setErroTelefone(''); }} onBlur={() => telefone && setErroTelefone(validarTelefone(telefone))} required fullWidth autoFocus error={!!erroTelefone} helperText={erroTelefone || undefined} />
            <Button type="submit" fullWidth size="compact">Concluir cadastro</Button>
          </Box>
        ) : (
        <>
        {/* Prioridade: Login social com Google */}
        {googleClientId ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            <Box
              ref={gsiContainerRef}
              sx={{
                width: '100%',
                mt: '18px',
                display: gsiPronto ? 'flex' : 'none',
                justifyContent: 'center',
                minHeight: 48,
              }}
            />
            {!gsiPronto && (
              <ButtonBase onClick={handleGoogleFallbackClick} sx={gbtnSx}>
                <GoogleLogo />
                <span>Entrar com Google</span>
              </ButtonBase>
            )}
          </Box>
        ) : (
          <Box>
            <ButtonBase onClick={handleGoogleFallbackClick} sx={gbtnSx}>
              <GoogleLogo />
              <span>Entrar com Google</span>
            </ButtonBase>
            {mostrarAvisoConfig && (
              <Alert
                severity="info"
                sx={{ mt: 1.5, borderRadius: '14px', fontSize: 13.5, textAlign: 'left', alignItems: 'center' }}
              >
                Login com Google em configuração — você já pode entrar com e-mail abaixo.
              </Alert>
            )}
          </Box>
        )}

        {gsiErro && (
          <Alert severity="warning" sx={{ mt: 1.5, borderRadius: '14px', fontSize: 13.5, textAlign: 'left' }}>
            {gsiErro}
          </Alert>
        )}

        <Divider sx={{ my: 1.75, color: c.muted, fontSize: 13, fontWeight: 700 }}>ou</Divider>

        {/* Opção secundária: E-mail */}
        {!mostrarEmail ? (
          <Button
            fullWidth
            variant="outlined"
            size="compact"
            onClick={() => setMostrarEmail(true)}
            sx={{ fontSize: 15 }}
          >
            Entrar com e-mail
          </Button>
        ) : (
          <Box component="form" onSubmit={handleEmailSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, textAlign: 'left' }}>
            <TextField
              label="Seu nome"
              value={nome}
              onChange={(ev) => {
                setNome(ev.target.value);
                setErroEmail('');
              }}
              placeholder="Como os vizinhos te chamam"
              required
              autoFocus
              fullWidth
            />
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
              fullWidth
            />
            <CampoTelefone
              label="Telefone / WhatsApp"
              value={telefone}
              onValueChange={(v) => {
                setTelefone(v);
                setErroTelefone('');
              }}
              onBlur={() => telefone && setErroTelefone(validarTelefone(telefone))}
              error={!!erroTelefone}
              helperText={erroTelefone || undefined}
              required
              fullWidth
            />
            <Button type="submit" fullWidth size="compact" sx={{ mt: 0.5 }}>
              Criar conta / entrar
            </Button>
          </Box>
        )}
        </>
        )}

        <Box sx={{ mt: '10px' }}>
          <ButtonBase
            onClick={onClose}
            sx={{
              minHeight: 44,
              px: 2,
              borderRadius: '12px',
              fontSize: 14.5,
              fontWeight: 800,
              color: c.navy,
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
            }}
          >
            Agora não
          </ButtonBase>
        </Box>

        <Typography sx={{ mt: '6px', fontSize: 11.5, color: '#7b8498', lineHeight: 1.35, fontWeight: 700 }}>
          Ao entrar, você concorda com os{' '}
          <Box component={Link} to="/termos" onClick={onClose} sx={{ color: 'inherit', fontWeight: 800 }}>
            Termos de uso
          </Box>{' '}
          e a{' '}
          <Box component={Link} to="/privacidade" onClick={onClose} sx={{ color: 'inherit', fontWeight: 800 }}>
            Política de privacidade
          </Box>
          . Contribuições de vizinhos são gratuitas; publicação oficial em nome da loja está sujeita a mensalidade conforme os Termos.
        </Typography>
      </DialogContent>
    </Dialog>
  );
}
