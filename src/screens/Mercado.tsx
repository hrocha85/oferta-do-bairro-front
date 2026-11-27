import { Box, Button, ButtonBase, Card, Rating, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Art, FotoOferta, Icon, Pill, Preco, Voltar } from '../components/ui';
import { abrirContato, type Acao } from '../components/contato';
import { useApp } from '../data/store';
import { brl, distancia } from '../data/util';
import { c } from '../theme';
import type { IconName } from '../art/art';

const ACT = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', border: `2px solid ${c.azul}`, borderRadius: '14px', height: 68, fontWeight: 700, fontSize: 16, color: c.azulNoite, bgcolor: '#fff', fontFamily: 'inherit' } as const;

export default function Mercado() {
  const { id = '' } = useParams();
  const { mercado, ofertas, cat, e, set, avisar } = useApp();
  const nav = useNavigate();
  const [aba, setAba] = useState(0);
  const m = mercado(id);
  if (!m) return <Tela aba="/mapa"><Box sx={{ p: 3 }}><Typography variant="h2">Mercado não encontrado</Typography></Box></Tela>;
  const os = ofertas.filter((o) => o.mercadoId === m.id);
  const avs = cat.avaliacoes.filter((a) => a.mercadoId === m.id);
  const seguindo = e.mercadosSeguidos.includes(m.id);
  const acoes: { a: Acao; l: string; i: IconName }[] = [{ a: 'whatsapp', l: 'WhatsApp', i: 'chat' }, { a: 'ligar', l: 'Ligar', i: 'phone' }, { a: 'instagram', l: 'Instagram', i: 'insta' }, { a: 'site', l: 'Site', i: 'globe' }];

  return (
    <Tela aba="/mapa" semFaixa>
      <Box sx={{ bgcolor: c.azulClaro, p: '0 16px 12px' }}>
        <Box sx={{ height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Box component="span" sx={{ bgcolor: c.grafite, color: '#fff', borderRadius: 99, px: '10px', py: '2px', fontSize: 13, fontWeight: 700 }}>Protótipo · dados fictícios</Box></Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: '4px' }}>
          <Voltar fundo="#fff" />
          <Pill onClick={() => { set((s) => ({ ...s, mercadosSeguidos: seguindo ? s.mercadosSeguidos.filter((x) => x !== m.id) : [...s.mercadosSeguidos, m.id] })); avisar(seguindo ? `Você deixou de seguir o ${m.nomeCurto}.` : `Seguindo! Você vai ver primeiro as ofertas do ${m.nomeCurto}.`); }}
            aria-pressed={seguindo} sx={{ bgcolor: seguindo ? '#fff' : c.azul, color: seguindo ? c.azulNoite : '#fff', border: seguindo ? `2px solid ${c.azul}` : 'none' }}>
            <Icon name={seguindo ? 'check' : 'heart'} size={20} /> {seguindo ? 'Seguindo' : 'Seguir'}
          </Pill>
        </Box>
        <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center', mt: '8px' }}>
          <Art name={m.arte} w={96} h={80} />
          <Box>
            <Typography variant="h4" component="h1" sx={{ fontSize: 25 }}>{m.nome}</Typography>
            <Typography sx={{ fontSize: 18 }}><Box component="b" sx={{ color: m.abertoAgora ? c.verde : c.vermelho }}>{m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {m.horario}</Typography>
          </Box>
        </Box>
        <Typography sx={{ fontSize: 18, mt: '6px' }}>{distancia(m.distanciaM)} · {m.endereco}</Typography>
      </Box>
      <Box sx={{ px: '18px', mt: '12px', pb: 2 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
          {acoes.map((x) => <ButtonBase key={x.a} sx={ACT} onClick={() => abrirContato(m, x.a, avisar)}><Icon name={x.i} size={26} />{x.l}</ButtonBase>)}
          <Button sx={{ gridColumn: 'span 2', height: 68, borderRadius: '14px', fontSize: 19 }} startIcon={<Icon name="route" size={28} />} onClick={() => abrirContato(m, 'rota', avisar)}>Traçar rota</Button>
        </Box>
        <Tabs value={aba} onChange={(_, v) => setAba(v)} variant="fullWidth" sx={{ mt: '12px' }}>
          <Tab label={`Ofertas ativas (${os.length})`} />
          <Tab label="Avaliações da comunidade" />
        </Tabs>
        {aba === 0 ? (
          <Stack spacing="10px" sx={{ mt: '10px' }}>
            {os.map((o) => (
              <Card key={o.id} component={ButtonBase} onClick={() => nav(`/oferta/${o.id}`)} sx={{ p: '10px', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'flex-start', textAlign: 'left', fontFamily: 'inherit', width: '100%' }}>
                <FotoOferta o={o} w={128} h={90} artW={70} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 19 }}>{o.nome}</Typography>
                  <Preco v={brl(o.preco)} size={30} />
                  <Typography sx={{ fontSize: 16, color: c.cinza }}>{o.fonte === 'Comunidade' ? 'Enviada por um vizinho' : `Fonte: ${o.fonte}`}</Typography>
                </Box>
              </Card>
            ))}
          </Stack>
        ) : (
          <Stack spacing="10px" sx={{ mt: '10px' }}>
            {!avs.length && <Typography sx={{ color: c.cinza }}>Ainda não há avaliações. Seja a primeira pessoa a avaliar!</Typography>}
            {avs.map((a) => (
              <Card key={a.id} sx={{ p: '12px' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>{a.autor}</b><Rating value={a.nota} readOnly aria-label={`${a.nota} de 5 estrelas`} /></Box>
                <Typography sx={{ mt: '4px' }}>{a.texto}</Typography>
                <Typography sx={{ fontSize: 15, color: c.cinza }}>{a.quando}</Typography>
              </Card>
            ))}
          </Stack>
        )}
      </Box>
    </Tela>
  );
}
