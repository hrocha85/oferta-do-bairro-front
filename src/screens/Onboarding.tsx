import { Box, Button, ButtonBase, InputAdornment, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Art, Icon, Logo } from '../components/ui';
import { useApp } from '../data/store';
import { c } from '../theme';

const PASSO = { flex: 1, bgcolor: c.azulClaro, borderRadius: '18px', p: '10px 10px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' } as const;
const NUM = { width: 30, height: 30, borderRadius: '50%', bgcolor: c.azul, color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 } as const;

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
      <Box sx={{ maxWidth: 640, mx: 'auto', px: { xs: '18px', md: '28px' }, pt: { xs: '6px', md: '16px' }, pb: 4 }}>
        <Logo size={30} />
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 26, md: 30 }, mt: '14px', mb: '12px' }}>Boas-vindas! As ofertas do seu bairro num lugar só.</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <Box sx={PASSO}><Box sx={NUM}>1</Box><Art name="phoneIg" w={70} /><Typography sx={{ fontSize: 18 }}><b>A gente junta</b> as ofertas dos mercados perto de você</Typography></Box>
          <Box sx={PASSO}><Box sx={NUM}>2</Box><Art name="neighbors" w={112} h={70} /><Typography sx={{ fontSize: 18 }}><b>Os vizinhos confirmam</b> o preço com um joinha</Typography></Box>
        </Box>

        <Typography variant="sec" component="label" htmlFor="bairro" sx={{ mt: '14px', mb: '8px' }}>Onde você mora?</Typography>
        <TextField id="bairro" fullWidth value={bairro} onChange={(ev) => { setBairro(ev.target.value); setErro(''); }} placeholder="Digite o bairro ou o CEP"
          error={!!erro} helperText={erro || undefined} autoComplete="postal-code"
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Icon name="search" size={24} color={c.cinza} /></InputAdornment> }, formHelperText: { sx: { fontSize: 16 } } }}
          sx={{ '& .MuiOutlinedInput-root': { height: 58 } }} />
        <Button variant="outlined" size="compact" fullWidth sx={{ mt: '10px' }} onClick={usarGps} disabled={buscandoGps} startIcon={<Icon name="gps" size={26} />}>
          {buscandoGps ? 'Procurando…' : 'Usar minha localização'}
        </Button>

        <Typography variant="sec" component="h2" sx={{ mt: '14px', mb: '8px', fontSize: 21 }}>
          Mercados favoritos <Box component="span" sx={{ fontFamily: 'Atkinson Hyperlegible', fontWeight: 400, fontSize: 18, color: c.cinza }}>(opcional, até 3)</Box>
        </Typography>
        <Box sx={{ display: 'flex', gap: '10px' }} role="group" aria-label="Mercados favoritos">
          {opcoes.map((m) => {
            const sel = favs.includes(m.id);
            return (
              <ButtonBase key={m.id} onClick={() => toggle(m.id)} aria-pressed={sel}
                sx={{ flex: 1, flexDirection: 'column', border: `2.5px solid ${sel ? c.verde : c.borda}`, bgcolor: sel ? c.verdeClaro : '#fff', borderRadius: '16px', p: '6px 4px 8px', textAlign: 'center', fontWeight: 700, fontSize: 17, lineHeight: 1.15, position: 'relative', minHeight: 110, fontFamily: 'inherit', color: c.grafite }}>
                {sel && <Box sx={{ position: 'absolute', top: -10, right: -8, width: 28, height: 28, borderRadius: '50%', bgcolor: c.verde, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icon name="check" size={18} /></Box>}
                <Art name={m.arte} w={74} h={62} />
                <span>{m.nomeCurto}</span>
              </ButtonBase>
            );
          })}
        </Box>
        <Button fullWidth sx={{ mt: '16px' }} onClick={confirmar}>Confirmar e começar</Button>
      </Box>
    </Tela>
  );
}
