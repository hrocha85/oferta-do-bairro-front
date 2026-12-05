import { Box, Button, Drawer, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import {
  TITULO_CONVITE,
  TEXTO_CONVITE,
  elegivelParaConviteCompartilhar,
  executarCompartilhamentoApp,
  registrarDispensaConvite,
  registrarSessaoApp,
} from '../data/compartilharApp';
import { c, sh } from '../theme';
import { setPwaChromeBlocker } from './pwa/pwaChromeGate';

let tentarConviteGlobal: (() => void) | null = null;

/** Dispara verificação de convite (após adicionar à lista, etc.). */
export function tentarExibirConviteCompartilhar() {
  tentarConviteGlobal?.();
}

export function ConviteCompartilharProvider({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);

  const tentar = useCallback(() => {
    if (!elegivelParaConviteCompartilhar()) return;
    setAberto(true);
  }, []);

  useEffect(() => {
    registrarSessaoApp();
    const t = window.setTimeout(tentar, 1200);
    tentarConviteGlobal = tentar;
    return () => {
      window.clearTimeout(t);
      if (tentarConviteGlobal === tentar) tentarConviteGlobal = null;
    };
  }, [tentar]);

  useEffect(() => {
    setPwaChromeBlocker('convite-compartilhar', aberto);
    return () => setPwaChromeBlocker('convite-compartilhar', false);
  }, [aberto]);

  const dispensar = () => {
    registrarDispensaConvite();
    setAberto(false);
  };

  const compartilhar = async () => {
    const r = await executarCompartilhamentoApp();
    if (r !== 'cancelado') setAberto(false);
  };

  return (
    <>
      {children}
      <Drawer
        anchor="bottom"
        open={aberto}
        onClose={dispensar}
        slotProps={{ root: { keepMounted: true } }}
        sx={{
          '& .MuiDrawer-paper': {
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            px: 2,
            pt: 2,
            pb: 3,
            maxWidth: 480,
            mx: 'auto',
            width: '100%',
            boxShadow: sh.card,
            border: `2px solid ${c.borda}`,
          },
        }}
      >
        <Box role="dialog" aria-labelledby="convite-compartilhar-titulo">
          <Typography id="convite-compartilhar-titulo" variant="h3" sx={{ fontSize: 22, mb: 1 }}>
            {TITULO_CONVITE}
          </Typography>
          <Typography sx={{ fontSize: 16, lineHeight: 1.45, color: c.grafite }}>{TEXTO_CONVITE}</Typography>
          <Button fullWidth sx={{ mt: 2, minHeight: 48 }} onClick={compartilhar}>
            Compartilhar no WhatsApp
          </Button>
          <Button fullWidth variant="outlined" size="compact" sx={{ mt: 1 }} onClick={dispensar}>
            Agora não
          </Button>
        </Box>
      </Drawer>
    </>
  );
}