import { Box } from '@mui/material';
import type { Mercado, Oferta } from '../data/types';
import { SeloCampanha } from './SeloCampanha';
import { SeloClubeDare } from './SeloClubeDare';
import { SeloLojaOnline } from './SeloLojaOnline';
import { SeloValidadeOferta } from './SeloValidadeOferta';

/** Campanha (quando a loja publicou um nome) ao lado do texto de validade. */
export function SelosOferta({
  o,
  mercado,
  compacto = false,
}: {
  o: Oferta;
  mercado?: Pick<Mercado, 'id' | 'rede' | 'nome' | 'nomeCurto'> | null;
  compacto?: boolean;
}) {
  return (
    <Box
      sx={{
        mt: compacto ? '2px' : '4px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: compacto ? '4px' : '6px',
        minWidth: 0,
      }}
    >
      {o.campanha ? <SeloCampanha nome={o.campanha} compacto={compacto} /> : null}
      <Box sx={{ minWidth: 0, '& > *': { mt: '0 !important' } }}>
        <SeloValidadeOferta o={o} mercado={mercado} compacto={compacto} />
      </Box>
      <SeloClubeDare o={o} compacto={compacto} />
      <SeloLojaOnline o={o} compacto={compacto} />
    </Box>
  );
}
