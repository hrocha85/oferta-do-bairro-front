import { Box } from '@mui/material';
import { tamanhoDaOferta } from '../data/tamanhoProduto';
import type { Oferta } from '../data/types';
import { c } from '../theme';

/** Tamanho do produto ("200 ml", "500 g", "12 rolos") logo abaixo do nome, para o usuário comparar o que está levando. */
export function TamanhoOferta({ o, compacto = false }: { o: Pick<Oferta, 'nome' | 'unidade' | 'tamanho'>; compacto?: boolean }) {
  const texto = tamanhoDaOferta(o);
  if (!texto) return null;
  return (
    <Box
      component="span"
      data-testid="tamanho-oferta"
      aria-label={`Tamanho: ${texto}`}
      sx={{
        display: 'inline-block',
        mt: compacto ? '3px' : '5px',
        px: compacto ? '7px' : '9px',
        py: compacto ? '1px' : '2px',
        borderRadius: '8px',
        fontSize: compacto ? 12 : 14,
        fontWeight: 800,
        lineHeight: 1.3,
        color: c.ink,
        background: 'linear-gradient(180deg, #fff, #efe9d8)',
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.12)',
      }}
    >
      {texto}
    </Box>
  );
}
