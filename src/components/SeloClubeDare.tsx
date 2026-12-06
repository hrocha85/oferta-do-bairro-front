import { Box, Typography } from '@mui/material';
import { ofertaDeClube, rotuloSeloClube, TEXTO_ATIVACAO_CLUBE_DARE, URL_APP_CLUBE_DARE } from '../data/clubeDare';
import type { Oferta } from '../data/types';
import { c } from '../theme';

export function SeloClubeDare({
  o,
  compacto,
}: {
  o: Pick<Oferta, 'exigeClube' | 'precoClube' | 'cashbackClube'>;
  compacto?: boolean;
}) {
  if (!ofertaDeClube(o)) return null;
  return (
    <Box
      component="span"
      data-testid="selo-clube-dare"
      sx={{
        display: 'inline-block',
        bgcolor: '#E31948',
        color: '#fff',
        fontSize: compacto ? 10 : 11.5,
        fontWeight: 800,
        px: compacto ? '6px' : '8px',
        py: compacto ? '1px' : '2px',
        borderRadius: '6px',
        lineHeight: 1.2,
        letterSpacing: '.1px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), 0 1px 1px rgba(0,0,0,.2)',
      }}
    >
      {rotuloSeloClube(o)}
    </Box>
  );
}

export function NotaAtivacaoClubeDare({
  o,
}: {
  o: Pick<Oferta, 'exigeClube' | 'precoClube' | 'cashbackClube'>;
}) {
  if (!ofertaDeClube(o)) return null;
  return (
    <Box data-testid="nota-clube-dare" sx={{ mt: '10px' }}>
      <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: c.ink, fontWeight: 600 }}>
        {TEXTO_ATIVACAO_CLUBE_DARE}{' '}
        <Box
          component="a"
          href={URL_APP_CLUBE_DARE}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ color: '#E31948', fontWeight: 800, textDecoration: 'underline' }}
        >
          Baixar o app
        </Box>
      </Typography>
    </Box>
  );
}
