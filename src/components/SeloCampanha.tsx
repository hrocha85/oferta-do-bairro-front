import { Box } from '@mui/material';
import { c, fonts } from '../theme';

/** Selo laranja com o nome da campanha publicado pela loja. */
export function SeloCampanha({
  nome,
  compacto = false,
}: {
  nome: string;
  compacto?: boolean;
}) {
  return (
    <Box
      component="span"
      title={nome}
      sx={{
        display: 'inline-block',
        maxWidth: compacto ? 160 : 240,
        bgcolor: c.orange,
        color: '#fff',
        fontSize: compacto ? 10.5 : 12,
        fontWeight: 800,
        fontFamily: fonts.body,
        px: compacto ? '6px' : '8px',
        py: compacto ? '1px' : '2px',
        borderRadius: '6px',
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), 0 1px 1px rgba(0,0,0,.2)',
        textShadow: '0 -1px 0 rgba(120,50,0,.35)',
      }}
    >
      {nome}
    </Box>
  );
}
