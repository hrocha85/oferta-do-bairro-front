import { ButtonBase } from '@mui/material';
import type { MouseEvent } from 'react';
import { usePermissions } from '../config/useFeatureFlag';
import { ofertaNaLista, toggleOfertaNaLista } from '../data/listaOferta';
import { useApp } from '../data/store';
import type { Oferta } from '../data/types';
import { c, sh } from '../theme';
import { Icon } from './ui';

/** Botão redondo ao lado do preço: adiciona ou remove o produto da lista do usuário. */
export function BotaoListaOferta({ o }: { o: Oferta }) {
  const { e, set, avisar } = useApp();
  const { guard } = usePermissions();
  const naLista = ofertaNaLista(e.lista, o);

  const alternar = (ev: MouseEvent) => {
    ev.stopPropagation();
    ev.preventDefault();
    guard(
      'salvarLista',
      () => {
        const { lista, adicionou } = toggleOfertaNaLista(e.lista, o);
        set((s) => ({ ...s, lista }));
        avisar(adicionou ? 'Adicionado à lista' : 'Removido da lista');
      },
      'Entre para salvar sua lista.',
    );
  };

  return (
    <ButtonBase
      onClick={alternar}
      aria-pressed={naLista}
      aria-label={naLista ? `Remover ${o.nome} da lista` : `Adicionar ${o.nome} à lista`}
      sx={{
        flex: 'none',
        width: 44,
        height: 44,
        minWidth: 44,
        minHeight: 44,
        borderRadius: '50%',
        bgcolor: naLista ? c.verde : c.laranja,
        color: '#fff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: sh.raised,
        transition: 'transform .08s, box-shadow .08s',
        '&:active': { transform: 'translateY(2px)', boxShadow: sh.pressed },
      }}
    >
      <Icon name={naLista ? 'check' : 'plus'} size={22} color="#fff" />
    </ButtonBase>
  );
}