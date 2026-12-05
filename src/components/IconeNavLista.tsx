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
  const { navListaPulsando } = useListaAnimacao();

  return (
    <Box
      component="span"
      data-lista-nav-target=""
      className={navListaPulsando ? 'lista-nav-bounce' : undefined}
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