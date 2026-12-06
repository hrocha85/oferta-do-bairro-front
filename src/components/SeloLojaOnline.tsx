import { Box, Typography } from '@mui/material';
import { ofertaLojaOnline, ROTULO_PRECO_LOJA_ONLINE, TEXTO_PRECO_LOJA_ONLINE } from '../data/lojaOnline';
import type { Oferta } from '../data/types';
import { c } from '../theme';

export function SeloLojaOnline({
  o,
  compacto,
}: {
  o: Pick<Oferta, 'lojaOnline' | 'exigeClube' | 'precoClube' | 'cashbackClube'>;
  compacto?: boolean;
}) {
  if (!ofertaLojaOnline(o)) return null;
  return (
    <Box
      component="span"
      data-testid="selo-loja-online"
      sx={{
        display: 'inline-block',
        bgcolor: c.navy,
        color: '#fff',
        fontSize: compacto ? 10 : 11.5,
        fontWeight: 800,
        px: compacto ? '6px' : '8px',
        py: compacto ? '1px' : '2px',
        borderRadius: '6px',
        lineHeight: 1.2,
        letterSpacing: '.1px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25), 0 1px 1px rgba(0,0,0,.2)',
      }}
    >
      {ROTULO_PRECO_LOJA_ONLINE}
    </Box>
  );
}

export function NotaPrecoLojaOnline({
  o,
}: {
  o: Pick<Oferta, 'lojaOnline' | 'exigeClube' | 'precoClube' | 'cashbackClube'>;
}) {
  if (!ofertaLojaOnline(o)) return null;
  return (
    <Box data-testid="nota-loja-online" sx={{ mt: '10px' }}>
      <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: c.ink, fontWeight: 600 }}>
        {TEXTO_PRECO_LOJA_ONLINE}
      </Typography>
    </Box>
  );
}
