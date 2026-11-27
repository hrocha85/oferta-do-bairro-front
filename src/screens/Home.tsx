import { Box, ButtonBase, InputAdornment, InputBase, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CartaoOferta } from '../components/CartaoOferta';
import { InstalarPwaBanner } from '../components/InstalarPwaBanner';
import { Tela } from '../components/Layout';
import { Art, FotoOferta, Icon, Logo, Pill, Preco } from '../components/ui';
import { useApp } from '../data/store';
import type { Categoria } from '../data/types';
import { brl, buscaOfertas, distancia } from '../data/util';
import { c } from '../theme';
import type { ArtName } from '../art/art';

const CATS: { id: Categoria; nome: string; arte: ArtName; bg: string }[] = [
  { id: 'hortifruti', nome: 'Hortifrúti', arte: 'hortifruti', bg: '#E7F5E2' },
  { id: 'acougue', nome: 'Açougue', arte: 'acougue', bg: '#FDE7E7' },
  { id: 'limpeza', nome: 'Limpeza', arte: 'limpeza', bg: '#E3F1FC' },
  { id: 'mercearia', nome: 'Mercearia', arte: 'mercearia', bg: '#FFF3D6' },
];

export default function Home() {
  const { ofertas, cat, e, mercado } = useApp();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const categoria = params.get('cat') as Categoria | null;

  const setCat = (id: Categoria) => {
    const p = new URLSearchParams(params);
    if (categoria === id) p.delete('cat'); else p.set('cat', id);
    setParams(p, { replace: true });
  };

  const filtradas = useMemo(() => {
    let l = buscaOfertas(ofertas, cat.mercados, q);
    if (categoria) l = l.filter((o) => o.categoria === categoria);
    const dist = (id: string) => mercado(id)?.distanciaM ?? 9e9;
    return [...l].sort((a, b) => dist(a.mercadoId) - dist(b.mercadoId) || b.confirmacoes - a.confirmacoes);
  }, [ofertas, cat.mercados, q, categoria, mercado]);

  const destaques = ofertas.filter((o) => o.destaque);
  const buscando = !!q.trim() || !!categoria;
  const lista = buscando ? filtradas : filtradas.filter((o) => !o.destaque);

  return (
    <Tela>
      <Box sx={{ px: { xs: '18px', md: '28px' }, py: { xs: 0, md: 1 }, pb: 3 }}>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', mt: '4px', mb: '10px' }}>
          <Logo size={22} />
          <Pill onClick={() => nav('/boas-vindas')} sx={{ bgcolor: c.azulClaro, color: c.azulNoite, fontSize: 16, px: '12px', py: '4px', minHeight: 40, whiteSpace: 'nowrap' }} aria-label={`Bairro: ${e.bairro || 'Vila Esperança'}. Trocar bairro`}>
            <Icon name="map" size={20} /> {e.bairro || 'Vila Esperança'}
          </Pill>
        </Box>
        <InputBase value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="O que você quer comprar hoje?" type="search" fullWidth
          inputProps={{ 'aria-label': 'O que você quer comprar hoje?', enterKeyHint: 'search' }}
          startAdornment={<InputAdornment position="start"><Icon name="search" size={26} color={c.azul} /></InputAdornment>}
          sx={{ bgcolor: '#fff', border: `2.5px solid ${c.azul}`, borderRadius: '18px', height: 62, px: '14px', fontSize: 20, boxShadow: `0 3px 0 ${c.azulClaro}`, '& .MuiInputAdornment-root': { mr: '10px' }, '& input': { p: 0, textOverflow: 'ellipsis' }, '& input::-webkit-search-cancel-button': { display: 'none' }, '& input::placeholder': { color: c.cinza, opacity: 1 } }} />
        {!buscando && <InstalarPwaBanner />}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: '10px', mt: '12px' }} role="group" aria-label="Categorias">
          {CATS.map((k) => {
            const on = categoria === k.id;
            return (
              <ButtonBase key={k.id} onClick={() => setCat(k.id)} aria-pressed={on}
                sx={{ justifyContent: 'flex-start', gap: '8px', borderRadius: '16px', height: 58, px: '10px', fontWeight: 700, fontSize: 19, bgcolor: k.bg, fontFamily: 'inherit', color: c.grafite, outline: on ? `3px solid ${c.azulNoite}` : 'none', outlineOffset: -3 }}>
                <Art name={k.arte} w={42} /> {k.nome}{on && <Box component="span" sx={{ ml: 'auto', color: c.azulNoite }}><Icon name="check" size={22} /></Box>}
              </ButtonBase>
            );
          })}
        </Box>

        {!buscando && (<>
          <Typography variant="sec" component="h2" sx={{ mt: '16px', mb: '8px' }}>Destaques do dia</Typography>
          <Box sx={{ display: 'flex', gap: '12px', overflowX: 'auto', mr: { xs: '-18px', md: 0 }, pr: { xs: '18px', md: 0 }, scrollSnapType: 'x mandatory', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            {destaques.map((o, i) => {
              const m = mercado(o.mercadoId);
              const escuro = i % 2 === 0;
              return (
                <ButtonBase key={o.id} onClick={() => nav(`/oferta/${o.id}`)} sx={{ flex: 'none', width: { xs: 322, md: 340 }, borderRadius: '20px', bgcolor: escuro ? c.azulNoite : c.laranja, color: escuro ? '#fff' : c.grafite, p: '14px', display: 'flex', gap: '12px', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', scrollSnapAlign: 'start', fontFamily: 'inherit' }}>
                  <FotoOferta o={o} w={128} h={104} artW={80} bg="#fff" />
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: 19, lineHeight: 1.25 }}>{o.nome}</Typography>
                    <Preco v={brl(o.preco)} size={31} color={escuro ? '#fff' : c.azulNoite} sx={{ my: '4px' }} />
                    <Typography sx={{ fontSize: 17 }}>{m?.nomeCurto} · {distancia(m?.distanciaM ?? 0)}</Typography>
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
        </>)}

        <Typography variant="sec" component="h2" sx={{ mt: '18px', mb: '10px' }}>
          {buscando ? `${filtradas.length} ${filtradas.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}` : 'Ofertas perto de você'}
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: '12px' }}>
          {lista.map((o) => <CartaoOferta key={o.id} o={o} />)}
        </Box>
        {!lista.length && (
          <Box sx={{ textAlign: 'center', py: 3, bgcolor: c.azulClaro, borderRadius: '18px', mt: 2 }}>
            <Art name="cameraTag" w={140} h={105} />
            <Typography sx={{ fontWeight: 700, mt: 1 }}>Nenhuma oferta encontrada.</Typography>
            <Typography sx={{ color: c.cinza, fontSize: 17, px: 2 }}>Viu esse produto barato? Mande a foto da etiqueta em Contribuir.</Typography>
          </Box>
        )}
      </Box>
    </Tela>
  );
}
