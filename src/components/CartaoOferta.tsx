import { Box, Button, ButtonBase, Card, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { Oferta } from '../data/types';
import { brl, distancia } from '../data/util';
import { c } from '../theme';
import { Art, FotoOferta, Icon, Preco } from './ui';

/** Cartão de oferta da Home: foto com selo, preço grande e botão Valeu! (Joinha) */
export function CartaoOferta({ o }: { o: Oferta }) {
  const { mercado, e, toggleJoinha, confirmacoes } = useApp();
  const { distanciaEfetiva } = useGeolocalizacao();
  const { requireAuth } = useAuth();
  const nav = useNavigate();
  const m = mercado(o.mercadoId);
  const dei = !!e.joinhas[o.id];
  const n = confirmacoes(o);
  const distM = m ? distanciaEfetiva(m) : 0;
  return (
    <Card sx={{ p: '12px' }}>
      <ButtonBase onClick={() => requireAuth(() => nav(`/oferta/${o.id}`), 'Entre para ver os detalhes desta oferta.')} sx={{ display: 'flex', gap: '12px', width: '100%', justifyContent: 'flex-start', textAlign: 'left', borderRadius: '12px', fontFamily: 'inherit', alignItems: 'flex-start' }} aria-label={`Ver oferta: ${o.nome}, ${brl(o.preco)}`}>
        <FotoOferta o={o} w={128} h={104} artW={74} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 19, lineHeight: 1.2 }}>{o.nome}</Typography>
          <Preco v={brl(o.preco)} size={32} sx={{ my: '3px' }} />
          <Typography sx={{ fontSize: 17, color: c.cinza }}>{m?.nomeCurto} · {distancia(distM)}</Typography>
        </Box>
      </ButtonBase>
      <Box sx={{ display: 'flex', gap: '10px', mt: '10px', alignItems: 'center' }}>
        <Button color="success" size="compact" sx={{ flex: 1.3, px: '8px', whiteSpace: 'nowrap', ...(dei && { bgcolor: c.verdeClaro, color: c.verde, border: `2.5px solid ${c.verde}`, '&:hover': { bgcolor: c.verdeClaro } }) }}
          aria-pressed={dei} onClick={() => toggleJoinha(o)} startIcon={dei ? <Icon name="check" size={24} /> : <Art name="thumbs" w={24} />}>
          {dei ? 'Você confirmou' : 'Valeu! (Joinha)'}
        </Button>
        <Box sx={{ flex: 1, fontSize: 16, lineHeight: 1.15, color: c.verde, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Icon name="check" size={22} /> {n} {n === 1 ? 'vizinho confirmou' : 'vizinhos confirmaram'}
        </Box>
      </Box>
    </Card>
  );
}
