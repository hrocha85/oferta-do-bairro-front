import { Box, Skeleton, Stack } from '@mui/material';
import { c } from '../theme';

/** Esqueleto enquanto o código do painel (carregado sob demanda) baixa. */
export function TelaAdminCarregando() {
  return (
    <Box sx={{ minHeight: '100dvh', background: c.bg, px: 1.5, pt: 1.5 }} aria-busy="true" role="status" aria-label="Carregando painel" data-testid="esqueleto">
      <Skeleton variant="rounded" animation="wave" width={220} height={32} sx={{ mb: 2, borderRadius: '10px' }} />
      <Skeleton variant="rounded" animation="wave" height={44} sx={{ mb: 1.5, borderRadius: '12px' }} />
      <Stack spacing={1.25}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" animation="wave" height={96} sx={{ borderRadius: '14px' }} />)}</Stack>
    </Box>
  );
}
