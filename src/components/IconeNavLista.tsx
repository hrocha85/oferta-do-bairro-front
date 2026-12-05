import { useEffect, useRef } from 'react';
import { Badge, Box } from '@mui/material';
import { useListaAnimacao } from '../lista/ListaAnimacaoContext';
import { c } from '../theme';
import { Icon } from './ui';

/** Ícone da aba Lista com badge de contagem e alvo da animação de voo. */
export function IconeNavListaComContagem({
  count,
  size = 24,
  ativo,
}: {
  count: number;
  size?: number;
  ativo?: boolean;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const { navListaPulsando, alvoListaPulsando, seqBounceLista } = useListaAnimacao();

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const devePulsar = navListaPulsando && alvoListaPulsando === el;
    el.classList.remove('lista-nav-bounce');
    if (devePulsar) {
      void el.offsetWidth;
      el.classList.add('lista-nav-bounce');
    }
  }, [navListaPulsando, alvoListaPulsando, seqBounceLista]);

  return (
    <Box
      ref={spanRef}
      component="span"
      data-lista-nav-target=""
      sx={{ display: 'inline-flex', position: 'relative', lineHeight: 0 }}
    >
      <Badge
        badgeContent={count}
        invisible={count <= 0}
        max={99}
        sx={{
          '& .MuiBadge-badge': {
            fontSize: 10,
            fontWeight: 800,
            minWidth: 18,
            height: 18,
            bgcolor: c.laranja,
            color: '#fff',
            border: '2px solid #fff',
          },
        }}
      >
        <Icon name="list" size={size} color={ativo ? '#fff' : undefined} />
      </Badge>
    </Box>
  );
}