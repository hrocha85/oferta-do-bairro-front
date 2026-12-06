import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { apiAtiva } from '../data/api';
import { chamarApi, reenviarConfirmacaoApi, type EstadoRemoto } from '../data/contaApi';
import { ErroConta } from '../data/contaApi';
import { useApp } from '../data/store';

/** Aviso para quem criou a conta com e-mail e ainda não confirmou o endereço. */
export function BannerConfirmarEmail() {
  const { user, updateUser } = useAuth();
  const { avisar } = useApp();
  const [ocupado, setOcupado] = useState<'reenviar' | 'conferir' | null>(null);

  if (!apiAtiva || !user || user.provedor !== 'email' || user.emailVerificado !== false) return null;

  const reenviar = async () => {
    setOcupado('reenviar');
    try {
      const r = await reenviarConfirmacaoApi();
      if (r.jaConfirmado) {
        updateUser({ emailVerificado: true });
        avisar('Seu e-mail já está confirmado.');
      } else {
        avisar(r.emailEnviado === false ? 'Não consegui enviar o e-mail agora. Tente de novo em instantes.' : `Enviamos um novo e-mail para ${user.email}.`);
      }
    } catch (e) {
      avisar(e instanceof ErroConta ? e.message : 'Não foi possível reenviar agora. Tente de novo.');
    } finally {
      setOcupado(null);
    }
  };

  const conferir = async () => {
    setOcupado('conferir');
    try {
      const r = await chamarApi<EstadoRemoto>('GET', '/api/me');
      if (r.usuario.emailVerificado) {
        updateUser({ emailVerificado: true });
        avisar('E-mail confirmado. Obrigado!');
      } else {
        avisar('Ainda não aparece como confirmado. Abra o link do e-mail e tente de novo.');
      }
    } catch {
      avisar('Não foi possível conferir agora. Tente de novo.');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <Alert
      severity="info"
      role="status"
      sx={{ borderRadius: 0, fontSize: 13.5, fontWeight: 700, alignItems: 'center', flex: 'none', '& .MuiAlert-message': { width: '100%' } }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px' }}>
        <Box component="span" sx={{ flex: '1 1 220px' }}>
          Confirme seu e-mail: enviamos um link para <b>{user.email}</b>.
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" variant="outlined" onClick={() => void reenviar()} disabled={ocupado !== null} sx={{ minHeight: 36 }}>
            {ocupado === 'reenviar' ? <CircularProgress size={16} color="inherit" aria-label="Enviando" /> : 'Reenviar'}
          </Button>
          <Button size="small" variant="text" onClick={() => void conferir()} disabled={ocupado !== null} sx={{ minHeight: 36 }}>
            {ocupado === 'conferir' ? <CircularProgress size={16} color="inherit" aria-label="Conferindo" /> : 'Já confirmei'}
          </Button>
        </Box>
      </Box>
    </Alert>
  );
}
