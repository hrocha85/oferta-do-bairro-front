import { Box, Button, ButtonBase, InputAdornment, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Art, Icon, Voltar } from '../components/ui';
import { useApp } from '../data/store';
import { c, fonts, sh } from '../theme';

const PASSO = { flex: 1, background: `linear-gradient(180deg, #fff, ${c.paper2})`, boxShadow: sh.card, borderRadius: { xs: '18px', md: '20px' }, p: { xs: '12px', md: '16px' }, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '6px' } as const;
const NUM = { width: { xs: 30, md: 34 }, height: { xs: 30, md: 34 }, borderRadius: '50%', background: `linear-gradient(180deg, ${c.orange2}, ${c.orange3})`, color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: { xs: 16, md: 18 }, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), 0 2px 4px rgba(184,90,5,.3)' } as const;

export default function Onboarding() {
  const { e, set, cat, avisar } = useApp();
  const nav = useNavigate();
  const [bairro, setBairro] = useState(e.bairro);
  const [favs, setFavs] = useState<string[]>(e.favoritos);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [erro, setErro] = useState('');
  const opcoes = cat.mercados.slice(0, 3);

  const usarGps = () => {
    setBuscandoGps(true);
    const ok = () => { setBairro('Vila Esperança'); setErro(''); setBuscandoGps(false); avisar('Localização encontrada: Vila Esperança.'); };
    if (!navigator.geolocation) return ok();
    navigator.geolocation.getCurrentPosition(ok, () => { setBuscandoGps(false); setErro('Não deu para usar a localização. Digite o bairro ou o CEP.'); }, { timeout: 8000 });
  };
  const toggle = (id: string) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length >= 3 ? f : [...f, id]));
  const confirmar = () => {
    if (!bairro.trim()) { setErro('Digite o bairro ou o CEP, ou use sua localização.'); return; }
    set((s) => ({ ...s, onboardingFeito: true, bairro: bairro.trim(), favoritos: favs, mercadosSeguidos: Array.from(new Set([...s.mercadosSeguidos, ...favs])) }));
    nav('/', { replace: true });
  };

  return (
    <Tela aba={false}>
      <Box sx={{ maxWidth: { xs: 640, md: 1100 }, mx: 'auto', px: { xs: '18px', md: '28px' }, pt: { xs: '6px', md: '48px' }, pb: 4, display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: 'minmax(0,1fr) minmax(0,1fr)' }, columnGap: { md: '56px' }, alignItems: { md: 'start' } }}>
        <Box>
          <Box sx={{ mb: 1 }}>
            <Voltar />
          </Box>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 26, md: 40 }, mt: '8px', mb: '12px' }}>Informe seu bairro para ver ofertas mais perto de você.</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: { xs: '12px', md: '16px' } }}>
            <Box sx={PASSO}><Box sx={NUM}>1</Box><Art name="phoneIg" w={70} sx={{ width: { xs: 70, md: 96 }, height: { xs: 70, md: 96 } }} /><Typography sx={{ fontSize: 18 }}><b>A gente junta</b> as ofertas dos mercados perto de você</Typography></Box>
            <Box sx={PASSO}><Box sx={NUM}>2</Box><Art name="neighbors" w={112} h={70} sx={{ width: { xs: 112, md: 144 }, height: { xs: 70, md: 96 } }} /><Typography sx={{ fontSize: 18 }}><b>Os vizinhos confirmam</b> o preço com um joinha</Typography></Box>
          </Box>
        </Box>

        <Box sx={{ border: { md: `1.5px solid ${c.borda}` }, borderRadius: { md: '24px' }, p: { md: '28px' }, mt: { md: '8px' } }}>
          <Typography variant="sec" component="label" htmlFor="bairro" sx={{ mt: { xs: '14px', md: 0 }, mb: '8px' }}>Onde você mora?</Typography>
          <TextField id="bairro" fullWidth value={bairro} onChange={(ev) => { setBairro(ev.target.value); setErro(''); }} placeholder="Digite o bairro ou o CEP"
            error={!!erro} helperText={erro || undefined} autoComplete="postal-code"
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Icon name="search" size={24} color={c.cinza} /></InputAdornment> }, formHelperText: { sx: { fontSize: 16 } } }}
            sx={{ '& .MuiOutlinedInput-root': { height: 58 } }} />
          <Button variant="outlined" size="compact" fullWidth sx={{ mt: '10px' }} onClick={usarGps} disabled={buscandoGps} startIcon={<Icon name="gps" size={26} />}>
            {buscandoGps ? 'Procurando…' : 'Usar minha localização'}
          </Button>

          <Typography variant="sec" component="h2" sx={{ mt: '14px', mb: '8px', fontSize: 21 }}>
            Mercados favoritos <Box component="span" sx={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 15, color: c.muted }}>(opcional, até 3)</Box>
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: { xs: '10px', md: '16px' } }} role="group" aria-label="Mercados favoritos">
            {opcoes.map((m) => {
              const sel = favs.includes(m.id);
              return (
                <ButtonBase key={m.id} onClick={() => toggle(m.id)} aria-pressed={sel}
                  sx={{ flexDirection: 'column', border: `2.5px solid ${sel ? c.verde : c.borda}`, bgcolor: sel ? c.verdeClaro : '#fff', borderRadius: '16px', p: { xs: '6px 4px 8px', md: '10px 6px 12px' }, textAlign: 'center', fontWeight: 700, fontSize: { xs: 17, md: 19 }, lineHeight: 1.15, position: 'relative', minHeight: { xs: 110, md: 150 }, fontFamily: 'inherit', color: c.grafite }}>
                  {sel && <Box sx={{ position: 'absolute', top: -10, right: -8, width: 28, height: 28, borderRadius: '50%', bgcolor: c.verde, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icon name="check" size={18} /></Box>}
                  <Art name={m.arte} w={74} h={62} sx={{ width: { xs: 74, md: 96 }, height: { xs: 62, md: 80 } }} />
                  <span>{m.nomeCurto}</span>
                </ButtonBase>
              );
            })}
          </Box>
          <Button fullWidth sx={{ mt: '16px' }} onClick={confirmar}>Salvar bairro e ver ofertas</Button>
          <Button variant="outlined" size="compact" fullWidth sx={{ mt: '10px' }} onClick={() => nav('/', { replace: true })}>
            Continuar sem informar bairro
          </Button>
        </Box>
      </Box>
    </Tela>
  );
}
