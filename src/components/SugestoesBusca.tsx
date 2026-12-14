import { Box, ButtonBase, Skeleton, Typography } from '@mui/material';
import type { Sugestao } from '../data/indiceBusca';
import { c, fonts, sh } from '../theme';
import { Icon } from './ui';

export const ID_LISTA_SUGESTOES = 'sugestoes-busca';
export const idSugestao = (i: number) => `sugestao-busca-${i}`;

const rotuloOfertas = (n: number) => `${n} ${n === 1 ? 'oferta' : 'ofertas'}`;

interface Props {
  sugestoes: Sugestao[];
  carregando: boolean;
  ativa: number;
  onEscolher: (texto: string) => void;
}

/** Lista logo abaixo do campo de busca: grafia correta dos produtos do catálogo e quantas ofertas cada um tem. */
export function SugestoesBusca({ sugestoes, carregando, ativa, onEscolher }: Props) {
  if (!carregando && !sugestoes.length) return null;
  return (
    <Box
      id={ID_LISTA_SUGESTOES}
      role="listbox"
      aria-label="Sugestões de busca"
      aria-busy={carregando}
      // não tira o foco do campo ao tocar (senão o teclado fecha antes do toque valer)
      onPointerDown={(ev) => ev.preventDefault()}
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 'calc(100% + 6px)',
        zIndex: 30,
        borderRadius: '14px',
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`,
        boxShadow: sh.card,
      }}
    >
      {carregando
        ? Array.from({ length: 3 }, (_, i) => (
            <Box key={i} aria-hidden sx={{ display: 'flex', alignItems: 'center', gap: '10px', minHeight: 48, px: '14px' }}>
              <Skeleton variant="circular" width={18} height={18} animation="wave" />
              <Skeleton variant="rounded" height={14} animation="wave" sx={{ flex: 1, maxWidth: 180 }} />
              <Skeleton variant="rounded" width={56} height={14} animation="wave" sx={{ ml: 'auto' }} />
            </Box>
          ))
        : sugestoes.map((s, i) => (
            <ButtonBase
              key={s.tipo + s.texto}
              id={idSugestao(i)}
              role="option"
              aria-selected={i === ativa}
              onClick={() => onEscolher(s.texto)}
              sx={{
                display: 'flex',
                width: '100%',
                justifyContent: 'flex-start',
                textAlign: 'left',
                gap: '10px',
                minHeight: 48,
                px: '14px',
                py: '6px',
                borderTop: i ? '1px solid rgba(60,45,10,.08)' : 'none',
                bgcolor: i === ativa ? 'rgba(60,45,10,.07)' : 'transparent',
              }}
            >
              <Icon name="search" size={18} color={c.muted} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: s.tipo === 'palavra' ? fonts.title : undefined,
                    fontWeight: s.tipo === 'palavra' ? 800 : 700,
                    fontSize: 15,
                    color: c.ink,
                    lineHeight: 1.2,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {s.texto}
                </Typography>
                {s.rotulo && <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: c.muted }}>{s.rotulo}</Typography>}
              </Box>
              <Typography sx={{ flex: 'none', fontSize: 12.5, fontWeight: 700, color: c.muted }}>{rotuloOfertas(s.ofertas)}</Typography>
            </ButtonBase>
          ))}
    </Box>
  );
}
