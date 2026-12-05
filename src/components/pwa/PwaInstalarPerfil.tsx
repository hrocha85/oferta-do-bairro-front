import { Box, Button, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Icon } from '../ui';
import { c } from '../../theme';
import { abrirInstalacaoPwa } from './pwaTextos';
import { isPwaStandalone } from './pwaUtils';
import { PWA_TEXTOS } from './pwaTextos';

/** Botão de instalação na tela Perfil (abre o fluxo global). */
export function PwaInstalarPerfil() {
  const [instalado, setInstalado] = useState(false);

  useEffect(() => {
    setInstalado(isPwaStandalone());
    const mq = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setInstalado(isPwaStandalone());
    mq.addEventListener?.('change', onChange);
    window.addEventListener('appinstalled', onChange);
    return () => {
      mq.removeEventListener?.('change', onChange);
      window.removeEventListener('appinstalled', onChange);
    };
  }, []);

  if (instalado) {
    return (
      <Box sx={{ mt: 2, p: 2, bgcolor: c.azulClaro, borderRadius: '16px', display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ color: c.verde, display: 'flex' }}>
          <Icon name="check" size={24} />
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: 17, color: c.azulNoite }}>{PWA_TEXTOS.perfilInstalado}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <Button
        variant="contained"
        color="secondary"
        fullWidth
        onClick={() => abrirInstalacaoPwa()}
        sx={{
          minHeight: 56,
          fontSize: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.5,
        }}
      >
        <Icon name="phone" size={24} /> {PWA_TEXTOS.perfilButton}
      </Button>
    </Box>
  );
}