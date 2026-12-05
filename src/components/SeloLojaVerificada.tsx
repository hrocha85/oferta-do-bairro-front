import { Box } from '@mui/material';
import { Icon } from './ui';
import { c } from '../theme';

export function SeloLojaVerificada({ compacto }: { compacto?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        bgcolor: c.verdeClaro,
        color: c.verde,
        borderRadius: '99px',
        px: compacto ? '7px' : '9px',
        py: compacto ? '1px' : '2px',
        fontSize: compacto ? 11 : 12.5,
        fontWeight: 800,
        lineHeight: 1.2,
        border: `1.5px solid ${c.verde}`,
      }}
    >
      <Icon name="check" size={compacto ? 14 : 16} color={c.verde} />
      Loja verificada
    </Box>
  );
}