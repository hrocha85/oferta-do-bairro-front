import { Box, Button, Link as MuiLink, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { TEXTO_BANNER_COOKIES, VERSAO_TERMOS } from '../config/termosTextos';
import { useApp } from '../data/store';
import { c, sh } from '../theme';
import { setPwaChromeBlocker } from './pwa/pwaChromeGate';
import { useEffect } from 'react';

const CHAVE_SESSAO = 'oferta-do-bairro:cookies-ok';

export function BannerCookies() {
  const { e, set } = useApp();
  const jaAceitou = e.termosAceitosVersao === VERSAO_TERMOS || sessionStorage.getItem(CHAVE_SESSAO) === VERSAO_TERMOS;

  useEffect(() => {
    setPwaChromeBlocker('cookies', !jaAceitou);
    return () => setPwaChromeBlocker('cookies', false);
  }, [jaAceitou]);

  if (jaAceitou) return null;

  const aceitar = () => {
    sessionStorage.setItem(CHAVE_SESSAO, VERSAO_TERMOS);
    set((s) => ({ ...s, termosAceitosVersao: VERSAO_TERMOS }));
  };

  return (
    <Box
      role="dialog"
      aria-label="Cookies e termos"
      sx={{
        position: 'fixed',
        left: { xs: 12, md: 24 },
        right: { xs: 12, md: 'auto' },
        bottom: { xs: 76, md: 24 },
        maxWidth: { md: 420 },
        zIndex: 1200,
        p: '14px 16px',
        borderRadius: '18px',
        bgcolor: '#fff',
        border: `2px solid ${c.borda}`,
        boxShadow: sh.card,
      }}
    >
      <Typography sx={{ fontSize: 15, lineHeight: 1.35, color: c.grafite }}>
        {TEXTO_BANNER_COOKIES}{' '}
        <MuiLink component={Link} to="/termos" sx={{ fontWeight: 800 }}>
          Ver Termos
        </MuiLink>
        .
      </Typography>
      <Button size="compact" fullWidth sx={{ mt: 1.25 }} onClick={aceitar}>
        Entendi
      </Button>
    </Box>
  );
}