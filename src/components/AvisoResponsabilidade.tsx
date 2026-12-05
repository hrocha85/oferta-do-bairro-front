import { Box, Typography, type SxProps, type Theme } from '@mui/material';
import { c } from '../theme';

export const TEXTO_AVISO_RESPONSABILIDADE =
  'Imagens de produtos meramente ilustrativas. Preços e ofertas vêm das lojas e dos usuários, que respondem pelo que publicam. Confira sempre na loja: vale o preço praticado por ela. Sem vínculo com as lojas e marcas citadas.';

export const TEXTO_AVISO_MARCAS =
  'Marcas e logotipos exibidos pertencem aos seus titulares e servem apenas para identificar a loja de cada oferta. O Ofertas do Bairro não tem vínculo, parceria ou patrocínio com nenhuma rede. Confira sempre o preço na loja.';

type VarianteAviso = 'rodape' | 'barra' | 'inline';

function InfoIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#5b6477" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8v.3" />
    </svg>
  );
}

export function AvisoResponsabilidade({
  variante = 'rodape',
  sx,
}: {
  variante?: VarianteAviso;
  sx?: SxProps<Theme>;
}) {
  if (variante === 'inline') {
    return (
      <Box
        component="aside"
        aria-label="Aviso de responsabilidade"
        sx={{
          bgcolor: c.paper,
          border: `1px solid ${c.borda}`,
          borderLeft: `4px solid ${c.orange}`,
          borderRadius: '12px',
          px: '12px',
          py: '9px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
          boxSizing: 'border-box',
          maxWidth: '100%',
          boxShadow: 'inset 0 1px 0 #fff, 0 1px 2px rgba(60,45,10,.08)',
          ...sx,
        }}
      >
        <Box sx={{ mt: '2px', flex: 'none', display: 'flex' }}>
          <InfoIcon size={15} />
        </Box>
        <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <Typography
            sx={{
              fontSize: { xs: 12, md: 12.5 },
              fontWeight: 700,
              lineHeight: 1.32,
              color: '#5b6477',
              overflowWrap: 'break-word',
            }}
          >
            {TEXTO_AVISO_RESPONSABILIDADE}
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: 11.5, md: 12 },
              fontWeight: 600,
              lineHeight: 1.32,
              color: '#5b6477',
              overflowWrap: 'break-word',
            }}
          >
            {TEXTO_AVISO_MARCAS}
          </Typography>
        </Box>
      </Box>
    );
  }

  const compacta = variante === 'barra';

  return (
    <Box
      component="footer"
      aria-label="Aviso de responsabilidade"
      sx={{
        flex: 'none',
        width: '100%',
        mt: compacta ? 0 : 'auto',
        bgcolor: c.bg,
        boxShadow: '0 -1px 0 rgba(60,45,10,.10)',
        px: compacta ? { xs: '14px', md: '24px' } : { xs: '16px', sm: '20px', md: '32px' },
        py: compacta ? { xs: '7px', md: '8px' } : { xs: '9px', md: '11px' },
        boxSizing: 'border-box',
        position: 'relative',
        zIndex: compacta ? 3 : 1,
        ...sx,
      }}
    >
      <Box
        sx={{
          maxWidth: 1240,
          mx: 'auto',
          width: '100%',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
        }}
      >
        <Box sx={{ mt: '2px', flex: 'none', display: 'flex' }}>
          <InfoIcon size={14} />
        </Box>
        <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <Typography
            sx={{
              fontSize: compacta ? { xs: 11.5, md: 12 } : { xs: 11.5, md: 12.5 },
              fontWeight: 700,
              lineHeight: 1.3,
              color: '#5b6477',
              overflowWrap: 'break-word',
            }}
          >
            {TEXTO_AVISO_RESPONSABILIDADE}
          </Typography>
          <Typography
            sx={{
              fontSize: compacta ? { xs: 11, md: 11.5 } : { xs: 11, md: 12 },
              fontWeight: 600,
              lineHeight: 1.3,
              color: '#5b6477',
              overflowWrap: 'break-word',
            }}
          >
            {TEXTO_AVISO_MARCAS}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
