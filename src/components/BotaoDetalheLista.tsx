import { Box, Button, ButtonBase, Typography } from '@mui/material';
import type { RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  alterarQuantidadeNaLista,
  itemDaOferta,
  ofertaNaLista,
  quantidadeItem,
} from '../data/listaOferta';
import { useApp } from '../data/store';
import type { Oferta } from '../data/types';
import { useAdicionarOfertaLista } from '../lista/useAdicionarOfertaLista';
import { c, fonts, sh } from '../theme';
import { Icon } from './ui';

export function BotaoDetalheLista({
  o,
  cardOrigemRef,
}: {
  o: Oferta;
  cardOrigemRef?: RefObject<HTMLElement | null>;
}) {
  const { e, set } = useApp();
  const nav = useNavigate();
  const adicionar = useAdicionarOfertaLista();
  const item = itemDaOferta(e.lista, o);
  const naLista = ofertaNaLista(e.lista, o);
  const qtd = item ? quantidadeItem(item) : 0;

  const mudarQtd = (delta: number) => {
    set((s) => ({ ...s, lista: alterarQuantidadeNaLista(s.lista, o, delta) }));
  };

  const sxBase = {
    minHeight: 52,
    fontSize: 17,
    borderRadius: '14px',
    fontFamily: fonts.title,
    fontWeight: 800,
  } as const;

  if (!naLista) {
    return (
      <Button
        color="secondary"
        fullWidth
        onClick={() => adicionar(o, cardOrigemRef?.current)}
        startIcon={<Icon name="plus" size={20} color="#fff" />}
        sx={sxBase}
      >
        Adicionar à lista
      </Button>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Button
          color="success"
          fullWidth
          onClick={() => nav('/lista')}
          startIcon={<Icon name="check" size={20} color="#fff" />}
          sx={sxBase}
        >
          Já está na lista
        </Button>
        <Box
          sx={{
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            bgcolor: c.verdeClaro,
            borderRadius: '14px',
            boxShadow: sh.raised,
            p: '4px',
          }}
        >
          <ButtonBase
            onClick={() => mudarQtd(-1)}
            aria-label={qtd <= 1 ? `Remover ${o.nome} da lista` : `Diminuir quantidade de ${o.nome}`}
            sx={{
              width: 40,
              height: 40,
              minWidth: 40,
              borderRadius: '10px',
              fontSize: 22,
              fontWeight: 800,
              color: c.navy,
            }}
          >
            −
          </ButtonBase>
          <Typography
            aria-label={`Quantidade ${qtd}`}
            sx={{ minWidth: 24, textAlign: 'center', fontWeight: 800, fontSize: 16, color: c.navy }}
          >
            {qtd}
          </Typography>
          <ButtonBase
            onClick={() => mudarQtd(1)}
            aria-label={`Aumentar quantidade de ${o.nome}`}
            sx={{
              width: 40,
              height: 40,
              minWidth: 40,
              borderRadius: '10px',
              fontSize: 22,
              fontWeight: 800,
              color: c.navy,
            }}
          >
            +
          </ButtonBase>
        </Box>
      </Box>
      <ButtonBase
        onClick={() => nav('/lista')}
        sx={{ mt: '6px', fontSize: 13.5, fontWeight: 800, color: c.navy, textDecoration: 'underline' }}
      >
        Ver lista
      </ButtonBase>
    </Box>
  );
}
