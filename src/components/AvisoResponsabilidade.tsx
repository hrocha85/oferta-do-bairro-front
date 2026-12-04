import { Box, Typography, type SxProps, type Theme } from '@mui/material';
import { Icon } from './ui';
import { c } from '../theme';

export const TEXTO_AVISO_RESPONSABILIDADE =
  'Imagens de produtos meramente ilustrativas. Preços e ofertas vêm das lojas e dos usuários, que respondem pelo que publicam. Confira sempre na loja: vale o preço praticado por ela. Sem vínculo com as lojas e marcas citadas.';

type VarianteAviso = 'rodape' | 'barra' | 'inline';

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
          bgcolor: c.azulClaro,
          border: `1.5px solid ${c.borda}`,
          borderLeft: `4px solid ${c.laranja}`,
          borderRadius: '12px',
          px: '12px',
          py: '10px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
          boxSizing: 'border-box',
          maxWidth: '100%',
          ...sx,
        }}
      >
        <Box sx={{ mt: '1px', flex: 'none', display: 'flex' }}>
          <Icon name="shield" size={18} color={c.azul} />
        </Box>
        <Typography
          sx={{
            fontSize: { xs: 13.5, md: 14 },
            lineHeight: 1.35,
            color: c.azulNoite,
            overflowWrap: 'break-word',
          }}
        >
          {TEXTO_AVISO_RESPONSABILIDADE}
        </Typography>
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
        bgcolor: compacta ? c.branco : c.azulClaro,
        borderTop: `2px solid ${c.laranja}`,
        px: compacta ? { xs: '12px', md: '24px' } : { xs: '14px', sm: '20px', md: '32px' },
        py: compacta ? { xs: '6px', md: '8px' } : { xs: '10px', md: '12px' },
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
        <Box sx={{ mt: '1px', flex: 'none', display: 'flex' }}>
          <Icon name="shield" size={compacta ? 16 : 18} color={c.azul} />
        </Box>
        <Typography
          sx={{
            fontSize: compacta ? { xs: 13, md: 13.5 } : { xs: 13.5, md: 14 },
            lineHeight: compacta ? 1.3 : 1.35,
            color: c.azulNoite,
            overflowWrap: 'break-word',
          }}
        >
          {TEXTO_AVISO_RESPONSABILIDADE}
        </Typography>
      </Box>
    </Box>
  );
}
