import { Box } from '@mui/material';
import { memo } from 'react';
import type { UnidadeOfertaAgrupada } from '../data/agruparOfertas';
import type { Oferta } from '../data/types';
import { CartaoOferta } from './CartaoOferta';
import { CartaoOfertaDeslizavel } from './CartaoOfertaDeslizavel';

export interface ItemGrade {
  oferta: Oferta;
  outrasUnidades: UnidadeOfertaAgrupada[];
}

interface Props {
  itens: ItemGrade[];
  onAdicionar: (oferta: Oferta, cardOrigem: HTMLElement | null) => boolean | void;
  onOcultar: (oferta: Oferta) => void;
}

/**
 * Grade de cartões da Home. Fica em `memo`: enquanto a pessoa digita na busca a Home redesenha a cada letra,
 * mas os cartões só são redesenhados quando a lista de ofertas muda (para a digitação não travar).
 */
export const GradeOfertas = memo(function GradeOfertas({ itens, onAdicionar, onOcultar }: Props) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: '14px', md: '18px' } }}>
      {itens.map((item) => (
        <CartaoOfertaDeslizavel
          key={item.oferta.id}
          onDeslizarDireita={(cardOrigem) => onAdicionar(item.oferta, cardOrigem)}
          onDeslizarEsquerda={() => onOcultar(item.oferta)}
        >
          <CartaoOferta o={item.oferta} outrasUnidades={item.outrasUnidades} />
        </CartaoOfertaDeslizavel>
      ))}
    </Box>
  );
});
