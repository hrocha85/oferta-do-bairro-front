import { Alert, Box, Button, Skeleton, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { confirmarEmailApi, ErroConta } from '../data/contaApi';
import { c } from '../theme';

type Estado = { tipo: 'carregando' } | { tipo: 'ok'; email: string; jaConfirmado: boolean } | { tipo: 'erro'; mensagem: string };

/** Tela do link do e-mail de confirmação: `/confirmar-email?token=...`. */
export default function ConfirmarEmail() {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const { user, updateUser, openLoginModal } = useAuth();
  const [estado, setEstado] = useState<Estado>(token ? { tipo: 'carregando' } : { tipo: 'erro', mensagem: 'Link incompleto. Abra o link direto do e-mail.' });
  const feito = useRef(false);

  useEffect(() => {
    if (!token || feito.current) return;
    feito.current = true;
    confirmarEmailApi(token)
      .then((r) => {
        setEstado({ tipo: 'ok', email: r.email, jaConfirmado: r.jaConfirmado });
        if (user && user.email.toLowerCase() === r.email.toLowerCase()) updateUser({ emailVerificado: true });
      })
      .catch((e) => setEstado({ tipo: 'erro', mensagem: e instanceof ErroConta ? e.message : 'Não foi possível confirmar agora. Tente de novo.' }));
    // roda uma vez por abertura do link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: 520, mx: 'auto', px: { xs: '18px', md: '28px' }, py: 3, pb: 5 }}>
        <Typography variant="h2" component="h1" sx={{ fontSize: 28 }}>Confirmar e-mail</Typography>
        <Box sx={{ mt: 2 }} aria-live="polite">
          {estado.tipo === 'carregando' && (
            <Box aria-busy="true" aria-label="Confirmando seu e-mail">
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="text" width="60%" sx={{ mt: 1.5 }} />
            </Box>
          )}
          {estado.tipo === 'ok' && (
            <>
              <Alert severity="success" sx={{ borderRadius: '14px', fontSize: 15 }}>
                {estado.jaConfirmado ? 'Este e-mail já estava confirmado.' : 'E-mail confirmado!'} <b>{estado.email}</b>
              </Alert>
              <Typography sx={{ mt: 2, color: c.cinza, fontSize: 15 }}>Pronto: sua conta está verificada.</Typography>
              <Button component={Link} to="/" size="compact" sx={{ mt: 2 }}>Ir para o início</Button>
            </>
          )}
          {estado.tipo === 'erro' && (
            <>
              <Alert severity="error" sx={{ borderRadius: '14px', fontSize: 15 }}>{estado.mensagem}</Alert>
              <Typography sx={{ mt: 2, color: c.cinza, fontSize: 15 }}>
                Entre na sua conta e use <b>Reenviar</b> no aviso do topo para receber um link novo.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                {!user && <Button size="compact" onClick={() => openLoginModal()}>Entrar</Button>}
                <Button component={Link} to="/" size="compact" variant="outlined">Ir para o início</Button>
              </Box>
            </>
          )}
        </Box>
      </Box>
    </Tela>
  );
}
