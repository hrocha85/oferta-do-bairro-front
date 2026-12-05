import { Box, Button, ButtonBase, Card, Rating, Tab, Tabs, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { usePermissions } from '../config/useFeatureFlag';
import { TEXTO_AVISO_MARCAS } from '../components/AvisoResponsabilidade';
import { MercadoVerificacao } from '../components/MercadoVerificacao';
import { SeloLojaVerificada } from '../components/SeloLojaVerificada';
import { Tela } from '../components/Layout';
import { PullToRefreshAtivo } from '../components/PullToRefresh';
import { BotaoListaOferta } from '../components/BotaoListaOferta';
import { FotoOferta, Icon, LojaArt, Pill, Preco, Voltar } from '../components/ui';
import { rotuloFonte } from '../data/ofertasCatalogo';
import { abrirContato, type Acao } from '../components/contato';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { ordenarOfertasPorTierImagem } from '../data/tierImagemOferta';
import { brl, distancia } from '../data/util';
import { c, sh } from '../theme';
import type { IconName } from '../art/art';

const ACT = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', borderRadius: '14px', minHeight: 64, fontWeight: 800, fontSize: 14.5, color: c.navy, background: 'linear-gradient(180deg, #ffffff, #f0ecdf)', boxShadow: sh.raised, textShadow: '0 1px 0 #fff', fontFamily: 'inherit', transition: 'transform .08s, box-shadow .08s', '&:active': { transform: 'translateY(3px)', boxShadow: sh.pressed } } as const;

export default function Mercado() {
  const { id = '' } = useParams();
  const { mercado, ofertas, cat, e, set, avisar } = useApp();
  const { distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const [aba, setAba] = useState(0);
  const m = mercado(id);
  const ctxImagem = useMemo(() => contextoImagemDoCatalogo(cat), [cat]);
  const os = useMemo(
    () =>
      ordenarOfertasPorTierImagem(
        ofertas.filter((o) => o.mercadoId === id),
        (a, b) => a.preco - b.preco || b.confirmacoes - a.confirmacoes,
        cat.imagensProduto,
        ctxImagem,
      ),
    [ofertas, id, cat.imagensProduto, ctxImagem],
  );
  if (!m) return <Tela aba="/mapa"><Box sx={{ p: 3 }}><Typography variant="h2">Mercado não encontrado</Typography></Box></Tela>;
  const avs = cat.avaliacoes.filter((a) => a.mercadoId === m.id);
  const seguindo = e.mercadosSeguidos.includes(m.id);
  const acoes: { a: Acao; l: string; i: IconName }[] = [{ a: 'whatsapp', l: 'WhatsApp', i: 'chat' }, { a: 'ligar', l: 'Ligar', i: 'phone' }, { a: 'instagram', l: 'Instagram', i: 'insta' }, { a: 'site', l: 'Site', i: 'globe' }];

  return (
    <Tela aba="/mapa">
      <PullToRefreshAtivo habilitado={aba === 0}>
      <Box sx={{ background: `linear-gradient(180deg, var(--paper), ${c.paper2})`, boxShadow: sh.card, p: { xs: '10px 16px 16px', md: '20px 32px 24px' } }}>
        <Box sx={{ maxWidth: 1240, mx: 'auto', width: '100%' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Voltar fundo="#fff" />
            <Pill onClick={() => { set((s) => ({ ...s, mercadosSeguidos: seguindo ? s.mercadosSeguidos.filter((x) => x !== m.id) : [...s.mercadosSeguidos, m.id] })); avisar(seguindo ? `Você deixou de seguir o ${m.nomeCurto}.` : `Seguindo! Você vai ver primeiro as ofertas do ${m.nomeCurto}.`); }}
              aria-pressed={seguindo} sx={{ bgcolor: seguindo ? '#fff' : c.azul, color: seguindo ? c.azulNoite : '#fff', border: seguindo ? `2px solid ${c.azul}` : 'none' }}>
              <Icon name={seguindo ? 'check' : 'heart'} size={20} /> {seguindo ? 'Seguindo' : 'Seguir'}
            </Pill>
          </Box>
          <Box sx={{ display: 'flex', gap: { xs: '16px', md: '24px' }, alignItems: 'center', mt: { xs: '12px', md: '18px' } }}>
            <LojaArt m={m} w={116} h={96} mostrarSelo />
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 25, md: 32 } }}>{m.nome}</Typography>
                {m.verificada && <SeloLojaVerificada />}
              </Box>
              <Typography sx={{ fontSize: 18, mt: '2px' }}><Box component="b" sx={{ color: m.abertoAgora ? c.verde : c.vermelho }}>{m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {m.horario}</Typography>
              <Typography sx={{ fontSize: 17, mt: '2px', color: c.cinza }}>{distancia(distanciaEfetiva(m))} · {m.endereco}</Typography>
            </Box>
          </Box>
        </Box>
      </Box>
      <Box sx={{ maxWidth: 1240, mx: 'auto', width: '100%', minWidth: 0, boxSizing: 'border-box', px: { xs: '18px', md: '32px' }, mt: { xs: '14px', md: '24px' }, pb: 5 }}>
        <Button
          fullWidth
          size="compact"
          sx={{ mt: { xs: '12px', md: '16px' }, minHeight: 52, fontSize: 18 }}
          startIcon={<Icon name="plus" size={26} />}
          onClick={() => guard('postarOferta', () => nav(`/contribuir?mercado=${m.id}`), 'Entre para contribuir com uma oferta desta loja.')}
        >
          Contribuir com uma oferta
        </Button>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr 1fr', sm: 'repeat(5, 1fr)' }, gap: { xs: '10px', md: '14px' }, mt: '12px' }}>
          {acoes.map((x) => <ButtonBase key={x.a} sx={ACT} onClick={() => abrirContato(m, x.a, avisar)}><Icon name={x.i} size={26} />{x.l}</ButtonBase>)}
          <Button sx={{ gridColumn: { xs: 'span 2', sm: 'span 1' }, height: 68, borderRadius: '14px', fontSize: 19 }} startIcon={<Icon name="route" size={28} />} onClick={() => abrirContato(m, 'rota', avisar)}>Traçar rota</Button>
        </Box>
        <MercadoVerificacao m={m} />
        <Box
          component="aside"
          aria-label="Aviso sobre marcas e logotipos"
          sx={{
            mt: '12px',
            p: '10px 12px',
            borderRadius: '12px',
            bgcolor: c.paper,
            border: `1px solid ${c.borda}`,
          }}
        >
          <Typography sx={{ fontSize: 12, color: c.muted, lineHeight: 1.35, fontWeight: 600 }}>
            {TEXTO_AVISO_MARCAS}
          </Typography>
          <Box sx={{ mt: '6px' }}>
            <Box
              component={Link}
              to={`/fale-conosco?tipo=sou_loja&assunto=${encodeURIComponent(`Remoção de logo — ${m.nome}`)}`}
              sx={{
                fontSize: 12,
                fontWeight: 700,
                color: c.muted,
                textDecoration: 'underline',
                '&:hover': { color: c.navy },
              }}
            >
              Sou dessa loja e quero remover o logo
            </Box>
          </Box>
        </Box>
        <Tabs value={aba} onChange={(_, v) => setAba(v)} variant="fullWidth" sx={{ mt: { xs: '16px', md: '24px' } }}>
          <Tab label={`Ofertas ativas (${os.length})`} />
          <Tab label="Avaliações da comunidade" />
        </Tabs>
        {aba === 0 ? (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: '12px', md: '16px' }, mt: '16px' }}>
            {!os.length && (
              <Typography sx={{ color: c.cinza, py: 3, gridColumn: '1 / -1', textAlign: 'center', fontWeight: 700 }}>
                Esta loja ainda não tem ofertas ativas no momento. Volte em breve ou contribua com uma foto da etiqueta.
              </Typography>
            )}
            {os.map((o) => (
              <Card key={o.id} data-lista-card-origem="" sx={{ position: 'relative', p: '12px', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'flex-start', textAlign: 'left', fontFamily: 'inherit', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', borderRadius: '16px', transition: 'transform .15s ease, box-shadow .15s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 6px 18px rgba(0,0,0,0.08)' } }}>
                <ButtonBase
                  onClick={() => guard('verDetalhe', () => nav(`/oferta/${o.id}`), 'Entre para ver os detalhes desta oferta.')}
                  aria-label={`Ver oferta: ${o.nome}, ${brl(o.preco)}`}
                  sx={{ position: 'absolute', inset: 0, zIndex: 1, borderRadius: 'inherit' }}
                />
                <FotoOferta
                  o={o}
                  w={128}
                  h={96}
                  artW={70}
                  imagensProduto={cat.imagensProduto}
                  contextoImagem={ctxImagem}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontSize: 19,
                      lineHeight: 1.2,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {o.nome}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', my: '2px' }}>
                    <Preco v={brl(o.preco)} size={30} />
                    <Box sx={{ position: 'relative', zIndex: 2 }}>
                      <BotaoListaOferta o={o} />
                    </Box>
                  </Box>
                  <Typography sx={{ fontSize: 15, color: c.cinza }}>{rotuloFonte(o)}</Typography>
                </Box>
              </Card>
            ))}
          </Box>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: '12px', md: '16px' }, mt: '16px' }}>
            {!avs.length && <Typography sx={{ color: c.cinza, py: 3, gridColumn: '1 / -1', textAlign: 'center' }}>Ainda não há avaliações. Seja a primeira pessoa a avaliar!</Typography>}
            {avs.map((a) => (
              <Card key={a.id} sx={{ p: '16px', borderRadius: '16px', bgcolor: '#fff' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>{a.autor}</b><Rating value={a.nota} readOnly aria-label={`${a.nota} de 5 estrelas`} /></Box>
                <Typography sx={{ mt: '8px', fontSize: 17 }}>{a.texto}</Typography>
                <Typography sx={{ fontSize: 15, color: c.cinza, mt: '6px' }}>{a.quando}</Typography>
              </Card>
            ))}
          </Box>
        )}
      </Box>
      </PullToRefreshAtivo>
    </Tela>
  );
}
