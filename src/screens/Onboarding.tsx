import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AutocompleteLocalizacao } from '../components/AutocompleteLocalizacao';
import { Tela } from '../components/Layout';
import { Art, Icon, Voltar } from '../components/ui';
import { useFeatureFlags } from '../config/useFeatureFlag';
import {
  geocodificarReversa,
  mensagemCidadesPermitidas,
  obterPosicaoGps,
  cidadePermitida,
  type LocalizacaoResolvida,
} from '../data/geocodificacao';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import { c, fonts, sh } from '../theme';

const PASSO = { flex: 1, background: `linear-gradient(180deg, #fff, ${c.paper2})`, boxShadow: sh.card, borderRadius: { xs: '18px', md: '20px' }, p: { xs: '12px', md: '16px' }, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '6px' } as const;
const NUM = { width: { xs: 30, md: 34 }, height: { xs: 30, md: 34 }, borderRadius: '50%', background: `linear-gradient(180deg, ${c.orange2}, ${c.orange3})`, color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: { xs: 16, md: 18 }, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), 0 2px 4px rgba(184,90,5,.3)' } as const;

const SAFETY_GPS_MS = 15000;

export default function Onboarding() {
  const { e, set, cat, avisar } = useApp();
  const flags = useFeatureFlags();
  const { definirLocalizacao } = useGeolocalizacao();
  const nav = useNavigate();
  const [textoCampo, setTextoCampo] = useState(e.bairro);
  const [local, setLocal] = useState<LocalizacaoResolvida | null>(() =>
    e.lat != null && e.lng != null
      ? { bairro: e.bairro, cidade: e.cidade ?? '', lat: e.lat, lng: e.lng, rotulo: e.bairro }
      : null,
  );
  const [favs, setFavs] = useState<string[]>(e.favoritos);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [erro, setErro] = useState('');
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opcoes = cat.mercados.slice(0, 3);

  const aplicarLocal = useCallback(
    (loc: LocalizacaoResolvida) => {
      if (!cidadePermitida(flags, loc.cidade)) {
        setErro(mensagemCidadesPermitidas(flags));
        return;
      }
      setLocal(loc);
      setTextoCampo(loc.rotulo);
      setErro('');
      definirLocalizacao({ lat: loc.lat, lng: loc.lng });
    },
    [definirLocalizacao, flags],
  );

  const usarGps = async () => {
    setBuscandoGps(true);
    setErro('');
    if (safetyRef.current) clearTimeout(safetyRef.current);
    safetyRef.current = setTimeout(() => setBuscandoGps(false), SAFETY_GPS_MS);

    try {
      const pos = await obterPosicaoGps(10000);
      const rev = await geocodificarReversa(pos.lat, pos.lng);
      if (!rev) {
        setErro('Não deu para usar a localização. Digite o bairro ou o CEP.');
        return;
      }
      if (!cidadePermitida(flags, rev.cidade)) {
        setErro(mensagemCidadesPermitidas(flags));
        return;
      }
      aplicarLocal(rev);
      avisar(`Localização encontrada: ${rev.rotulo}.`);
    } catch (err: unknown) {
      const geoErr = err as GeolocationPositionError;
      if (geoErr?.code === 1) {
        setErro('Não deu para usar a localização. Digite o bairro ou o CEP.');
      } else {
        setErro('Não deu para usar a localização. Digite o bairro ou o CEP.');
      }
    } finally {
      if (safetyRef.current) {
        clearTimeout(safetyRef.current);
        safetyRef.current = null;
      }
      setBuscandoGps(false);
    }
  };

  const toggle = (id: string) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length >= 3 ? f : [...f, id]));

  const confirmar = () => {
    const texto = textoCampo.trim();
    if (!texto) {
      setErro('Digite o bairro ou o CEP, ou use sua localização.');
      return;
    }
    const comCoords = local && local.rotulo === texto;
    set((s) => ({
      ...s,
      onboardingFeito: true,
      bairro: texto,
      cidade: comCoords ? local.cidade : s.cidade,
      lat: comCoords ? local.lat : s.lat,
      lng: comCoords ? local.lng : s.lng,
      favoritos: favs,
      mercadosSeguidos: Array.from(new Set([...s.mercadosSeguidos, ...favs])),
    }));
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
          <Typography variant="sec" component="label" htmlFor="bairro" sx={{ mt: { xs: '14px', md: 0 }, mb: '8px', display: 'block' }}>Onde você mora?</Typography>
          <AutocompleteLocalizacao
            id="bairro"
            value={textoCampo}
            onChange={(t) => {
              setTextoCampo(t);
              setErro('');
              if (local && t !== local.rotulo) setLocal(null);
            }}
            onSelect={aplicarLocal}
            error={!!erro}
            helperText={erro || undefined}
          />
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