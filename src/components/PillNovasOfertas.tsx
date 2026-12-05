import { ButtonBase, Typography } from '@mui/material';
import { useDadosAtualizacao } from '../data/DadosAtualizacaoContext';
import { c, sh } from '../theme';
export function PillNovasOfertas() {
  const { novasPendentes, atualizarManualmente, atualizando } = useDadosAtualizacao();
  if (!novasPendentes) return null;

  return (
    <ButtonBase
      onClick={() => { void atualizarManualmente(); }}
      disabled={atualizando}
      aria-live="polite"
      sx={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        top: { xs: 52, md: 72 },
        zIndex: 1100,
        px: '16px',
        minHeight: 40,
        borderRadius: '99px',
        bgcolor: c.navy,
        color: '#fff',
        boxShadow: sh.card,
        gap: '8px',
        display: 'flex',
        alignItems: 'center',
        fontFamily: 'inherit',
        '&:disabled': { opacity: 0.85 },
      }}
    >
      <Typography component="span" sx={{ fontWeight: 800, fontSize: 14 }}>
        Novas ofertas, toque para atualizar
      </Typography>
    </ButtonBase>
  );
}