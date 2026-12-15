import { Box, Skeleton, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { c, sh } from '../theme';

const fundoPagina = `radial-gradient(120% 60% at 50% 0, #fbf9f3 0, ${c.bg} 60%)`;

function BarraInferior() {
  return (
    <Box
      aria-hidden
      sx={{
        display: { xs: 'flex', md: 'none' },
        height: 64,
        flex: 'none',
        alignItems: 'center',
        justifyContent: 'space-around',
        px: 1,
        background: 'linear-gradient(180deg, #fdfcf8, #ede8da)',
        boxShadow: '0 -2px 10px rgba(60,45,10,.08)',
      }}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} variant="rounded" animation="wave" width={44} height={36} sx={{ borderRadius: '12px' }} />
      ))}
    </Box>
  );
}

function Moldura({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        height: '100dvh',
        width: '100%',
        background: fundoPagina,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
      aria-busy="true"
      aria-live="polite"
    >
      <Typography component="p" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        Carregando ofertas do bairro…
      </Typography>
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', width: '100%' }}>{children}</Box>
      <BarraInferior />
    </Box>
  );
}

function CartaoOfertaEsqueleto() {
  return (
    <Box
      sx={{
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: sh.card,
      }}
    >
      {/* Mesma estrutura do CartaoOferta: parte amarela com altura flexível (mínimo 114) e o chip de tamanho. */}
      <Box className="skeuo-tag" sx={{ display: 'flex', gap: '12px', px: '12px', pt: '12px', pb: '10px', minHeight: 114, alignItems: 'flex-start', boxSizing: 'border-box' }}>
        <Skeleton variant="rounded" animation="wave" width={88} height={84} sx={{ flex: 'none', borderRadius: '12px' }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Skeleton animation="wave" width="88%" height={19} sx={{ mt: '1px' }} />
          <Skeleton animation="wave" width="62%" height={19} />
          <Skeleton animation="wave" variant="rounded" width={44} height={18} sx={{ mt: '3px', borderRadius: '8px' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', mt: '2px' }}>
            <Skeleton animation="wave" width={84} height={14} />
            <Skeleton animation="wave" variant="rounded" width={92} height={16} sx={{ borderRadius: '6px', bgcolor: 'rgba(255,140,40,.25)' }} />
          </Box>
          <Skeleton animation="wave" width={96} height={39} sx={{ mt: '4px', borderRadius: '8px' }} />
        </Box>
      </Box>
      <Box sx={{ px: '12px', py: '12px', background: 'linear-gradient(180deg, #f7f3e8, #efe9d8)' }}>
        <Skeleton animation="wave" width="60%" height={16} />
      </Box>
    </Box>
  );
}

export function EsqueletoHome() {
  return (
    <Moldura>
      <Box sx={{ px: { xs: '16px', sm: '24px', md: '32px' }, py: { xs: '8px', md: 2.5 }, maxWidth: 1240, width: '100%', mx: 'auto', boxSizing: 'border-box' }}>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', mb: '12px' }}>
          <Skeleton animation="wave" width={132} height={28} />
          <Skeleton animation="wave" variant="rounded" width={120} height={44} sx={{ borderRadius: '99px' }} />
        </Box>
        <Skeleton animation="wave" variant="rounded" height={48} sx={{ borderRadius: '14px', mb: '10px' }} />
        <Box sx={{ display: 'flex', gap: '8px', mb: '16px' }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} animation="wave" variant="rounded" width={i >= 4 ? 110 : 88} height={32} sx={{ borderRadius: '99px', flex: 'none' }} />
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '6px' }}>
          <Skeleton animation="wave" width={140} height={16} />
          <Skeleton animation="wave" width={72} height={16} />
        </Box>
        <Box sx={{ display: 'flex', gap: '8px', mb: '16px' }}>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} animation="wave" variant="rounded" width={118} height={40} sx={{ borderRadius: '99px', flex: 'none' }} />
          ))}
        </Box>
        <Skeleton animation="wave" width={220} height={26} sx={{ mb: '14px' }} />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: '14px', md: '18px' } }}>
          {Array.from({ length: 6 }, (_, i) => (
            <CartaoOfertaEsqueleto key={i} />
          ))}
        </Box>
      </Box>
    </Moldura>
  );
}

export function EsqueletoDetalhe() {
  return (
    <Moldura>
      <Box sx={{ p: { xs: '16px', md: '24px' }, maxWidth: 640, mx: 'auto', width: '100%', boxSizing: 'border-box' }}>
        <Skeleton animation="wave" variant="circular" width={44} height={44} />
        <Box sx={{ display: 'flex', gap: '16px', mt: '18px', alignItems: 'flex-start' }}>
          <Box sx={{ position: 'relative', width: 112, height: 112, flex: 'none' }}>
            <Skeleton variant="rounded" animation="wave" width={112} height={112} sx={{ borderRadius: '14px' }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Skeleton animation="wave" width="90%" height={28} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mt: 1 }}>
              <Skeleton animation="wave" variant="rounded" width={110} height={18} sx={{ borderRadius: '6px', bgcolor: 'rgba(255,140,40,.25)' }} />
              <Skeleton animation="wave" width="40%" height={18} />
            </Box>
            <Skeleton animation="wave" width={140} height={48} sx={{ mt: 2, borderRadius: '8px' }} />
          </Box>
        </Box>
        <Skeleton animation="wave" variant="rounded" height={72} sx={{ mt: 3, borderRadius: '16px' }} />
        <Skeleton animation="wave" variant="rounded" height={120} sx={{ mt: 2, borderRadius: '16px' }} />
        <Skeleton animation="wave" variant="rounded" height={56} sx={{ mt: 2, borderRadius: '16px' }} />
      </Box>
    </Moldura>
  );
}

export function EsqueletoMercado() {
  return (
    <Moldura>
      <Box sx={{ p: { xs: '16px', md: '24px' }, maxWidth: 1240, mx: 'auto', width: '100%', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton animation="wave" variant="circular" width={44} height={44} />
          <Skeleton animation="wave" variant="rounded" width={110} height={44} sx={{ borderRadius: '99px' }} />
        </Box>
        <Box sx={{ display: 'flex', gap: '16px', alignItems: 'center', mt: '16px' }}>
          <Skeleton animation="wave" variant="rounded" width={116} height={96} sx={{ borderRadius: '14px', flex: 'none' }} />
          <Box sx={{ flex: 1 }}>
            <Skeleton animation="wave" width="70%" height={32} />
            <Skeleton animation="wave" width="50%" height={18} sx={{ mt: 1 }} />
            <Skeleton animation="wave" width="80%" height={16} sx={{ mt: 1 }} />
          </Box>
        </Box>
        <Skeleton animation="wave" variant="rounded" height={52} sx={{ mt: 3, borderRadius: '14px' }} />
        <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {Array.from({ length: 4 }, (_, i) => (
            <Box key={i} sx={{ display: 'flex', gap: '12px', p: '10px', borderRadius: '16px', background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`, boxShadow: sh.card }}>
              <Skeleton animation="wave" variant="rounded" width={128} height={96} sx={{ flex: 'none', borderRadius: '12px' }} />
              <Box sx={{ flex: 1, pt: '6px' }}>
                <Skeleton animation="wave" width="85%" height={22} />
                <Skeleton animation="wave" width="40%" height={18} sx={{ mt: 1 }} />
                <Skeleton animation="wave" width={90} height={28} sx={{ mt: 1.5 }} />
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Moldura>
  );
}

/** Esqueleto da tela atual enquanto o catálogo (API ou JSON) ainda não chegou. */
export function EsqueletoCatalogo() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/oferta/')) return <EsqueletoDetalhe />;
  if (pathname.startsWith('/mercado/')) return <EsqueletoMercado />;
  return <EsqueletoHome />;
}
