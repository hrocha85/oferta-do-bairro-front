import { Box, Typography } from '@mui/material';
import { ofertaDesatualizada, rotuloColetadoEm, rotuloValidade } from '../data/ofertasCatalogo';
import { isLojaHortifruti } from '../data/lojaHortifruti';
import type { Mercado, Oferta } from '../data/types';
import { fonts } from '../theme';

export function SeloValidadeOferta({
  o,
  mercado,
  compacto = false,
}: {
  o: Oferta;
  mercado?: Pick<Mercado, 'id' | 'rede' | 'nome' | 'nomeCurto'> | null;
  compacto?: boolean;
}) {
  const horti = o.validadeEnquantoEstoque || isLojaHortifruti(mercado) || isLojaHortifruti({ id: o.mercadoId });
  const desatualizada = ofertaDesatualizada(o);
  const rotulo = rotuloValidade(o, { hortifruti: horti });
  const coletado = rotuloColetadoEm(o, { compacto });

  if (desatualizada) {
    return (
      <Box
        sx={{
          mt: compacto ? '2px' : '4px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: compacto ? '4px' : '6px',
        }}
      >
        <Box
          component="span"
          sx={{
            display: 'inline-block',
            bgcolor: '#8a6a12',
            color: '#fff',
            fontSize: compacto ? 10.5 : 12,
            fontWeight: 800,
            fontFamily: fonts.body,
            px: compacto ? '6px' : '7px',
            py: compacto ? '1px' : '2px',
            borderRadius: '6px',
            lineHeight: 1.2,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25), 0 1px 1px rgba(0,0,0,.2)',
          }}
        >
          Preço desatualizado
        </Box>
        {coletado && (
          <Typography sx={{ fontSize: compacto ? 10.5 : 12, fontWeight: 700, color: '#6b5600', lineHeight: 1.2 }}>
            {coletado}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Typography sx={{ fontSize: compacto ? 11.5 : 13, fontWeight: 700, color: '#6b5600', mt: compacto ? '2px' : '4px' }}>
      {rotulo}
    </Typography>
  );
}
