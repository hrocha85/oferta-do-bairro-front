import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AutorOferta } from '../components/AutorOferta';
import { Tela } from '../components/Layout';
import { AvisoResponsabilidade } from '../components/AvisoResponsabilidade';
import { Art, FotoOferta, Icon, IconeLoja, LogoLoja, PrecoTag, Selo, Voltar } from '../components/ui';
import { logoPublicoMercado } from '../data/lojaVerificacao';
import { logoDaLoja } from '../data/logosRedes';
import { abrirContato } from '../components/contato';
import { useFeatureFlags, usePermissions } from '../config/useFeatureFlag';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useConfirmacoes } from '../data/useConfirmacoes';
import { useApp } from '../data/store';
import { LIMITE_TEXTO_REPORTE, reporteValido } from '../data/reporteOferta';
import type { MotivoReporte } from '../data/types';
import { ofertaNaLista, toggleOfertaNaLista } from '../data/listaOferta';
import { useListaAnimacao } from '../lista/ListaAnimacaoContext';
import { tentarExibirConviteCompartilhar } from '../components/ConviteCompartilhar';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { precoAnterior, rotuloFonte, rotuloValidade } from '../data/ofertasCatalogo';
import { brl, distancia, norm } from '../data/util';
import { c, fonts, sh } from '../theme';
import type { IconName } from '../art/art';

const SRC = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  color: c.navy,
  background: 'linear-gradient(180deg, #ffffff, #f0ecdf)',
  boxShadow: sh.raised,
  borderRadius: '12px',
  px: '12px',
  py: '6px',
  fontWeight: 800,
  fontSize: 14,
  minHeight: 44,
  fontFamily: 'inherit',
  textShadow: '0 1px 0 #fff',
  transition: 'transform .08s, box-shadow .08s',
  '&:active': {
    transform: 'translateY(3px)',
    boxShadow: sh.pressed,
  },
} as const;

export default function Detalhe() {
  const { id = '' } = useParams();
  const app = useApp();
  const { oferta, ofertas, mercado, e, set, toggleJoinha, registrarReporte, cat, avisar, pontuar, colaborador, seguindoColaborador, toggleSeguirColaborador } = app;
  const { user, requireAuth } = useAuth();
  const flags = useFeatureFlags();
  const { distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const { celebrarAdicaoLista } = useListaAnimacao();
  const nav = useNavigate();
  const o = oferta(id);
  const confirmacoesOferta = useConfirmacoes(o?.id, o?.confirmacoes ?? 0);
  const [reportar, setReportar] = useState(false);
  const [motivo, setMotivo] = useState<MotivoReporte>('acabou');
  const [precoVisto, setPrecoVisto] = useState('');
  const [descricaoOutro, setDescricaoOutro] = useState('');
  const [comentario, setComentario] = useState('');
  const refCardLista = useRef<HTMLDivElement>(null);

  const outraOferta = useMemo(() => {
    if (!o) return undefined;
    const primeiraPalavra = norm(o.nome).split(/\s+/)[0];
    if (!primeiraPalavra) return undefined;
    return ofertas
      .filter((x) => x.id !== o.id && x.mercadoId !== o.mercadoId && norm(x.nome).includes(primeiraPalavra))
      .sort((a, b) => a.preco - b.preco)[0];
  }, [o, ofertas]);

  if (!o) {
    return (
      <Tela>
        <Box sx={{ p: 3, maxWidth: 640, mx: 'auto' }}>
          <Typography variant="h2">Oferta não encontrada</Typography>
          <Button sx={{ mt: 2 }} onClick={() => nav('/')}>Voltar ao início</Button>
        </Box>
      </Tela>
    );
  }

  const m = mercado(o.mercadoId)!;
  const distM = distanciaEfetiva(m);
  const minPe = Math.max(1, Math.round(distM / 75));
  const seguindo = e.ofertasSeguidas.includes(o.id);
  const dei = !!e.joinhas[o.id];
  const reportado = e.reportes[o.id];
  const refPreco = precoAnterior(o);
  const economia = refPreco != null ? refPreco - o.preco : 0;
  const temDesconto = refPreco != null;
  const pct = refPreco != null ? Math.round((economia / refPreco) * 100) : 0;
  const comentarios = [...e.comentarios.filter((x) => x.ofertaId === o.id), ...cat.comentarios.filter((x) => x.ofertaId === o.id)];
  const fotos = comentarios.filter((x) => x.foto);
  const n = confirmacoesOferta;
  const outraLoja = outraOferta ? mercado(outraOferta.mercadoId) : undefined;

  const seguir = () => {
    set((s) => ({ ...s, ofertasSeguidas: seguindo ? s.ofertasSeguidas.filter((x) => x !== o.id) : [...s.ofertasSeguidas, o.id] }));
    avisar(seguindo ? 'Você deixou de seguir esse item.' : 'Pronto! Vamos avisar quando esse item entrar em oferta.');
  };

  const adicionarALista = () => {
    guard(
      'salvarLista',
      () => {
        if (ofertaNaLista(e.lista, o)) {
          avisar('Este item já está na sua lista.');
          return;
        }
        const { lista, adicionou } = toggleOfertaNaLista(e.lista, o);
        if (!adicionou) return;
        set((s) => ({ ...s, lista }));
        celebrarAdicaoLista({
          nomeProduto: o.nome,
          cardOrigem: refCardLista.current,
          aoAdicionar: tentarExibirConviteCompartilhar,
        });
        avisar('Adicionado à lista');
      },
      'Entre para salvar sua lista.',
    );
  };

  const entradaReporte = { motivo, precoVisto, texto: descricaoOutro };
  const podeEnviarReporte = reporteValido(entradaReporte);

  const enviarReporte = () => {
    if (!registrarReporte(o, entradaReporte)) return;
    setReportar(false);
    setPrecoVisto('');
    setDescricaoOutro('');
  };

  const comentar = () => {
    const t = comentario.trim();
    if (!t) return;
    const autor = user?.nome?.trim() || 'Colaborador';
    set((s) => ({ ...s, comentarios: [{ id: Date.now().toString(36), ofertaId: o.id, autor, texto: t, quando: 'agora' }, ...s.comentarios] }));
    pontuar({ tipo: 'comentario', titulo: `Comentário: ${o.nome}`, detalhe: m.nomeCurto, pontos: cat.pontos.comentario });
    setComentario('');
    avisar('Comentário publicado.');
  };

  const fonteIcon: IconName = o.fonte === 'Site' ? 'globe' : o.fonte === 'Instagram' ? 'insta' : 'camera';

  return (
    <Tela
      aba={false}
      semAviso
      rodape={
        <Box
          sx={{
            flex: 'none',
            background: 'linear-gradient(180deg, #fdfcf8, #e7e2d4)',
            boxShadow: '0 -1px 0 rgba(255,255,255,.9), 0 -1px 0 1px rgba(60,45,10,.13), 0 -6px 14px rgba(60,45,10,.08)',
            p: '12px 16px 18px',
            display: { xs: 'block', md: 'none' },
          }}
        >
          <Button
            color="secondary"
            fullWidth
            onClick={() => adicionarALista()}
            startIcon={<Icon name="plus" size={20} color="#fff" />}
            sx={{
              minHeight: 52,
              fontSize: 17,
              borderRadius: '14px',
              fontFamily: fonts.title,
              fontWeight: 800,
            }}
          >
            Adicionar à lista
          </Button>
        </Box>
      }
    >
      {/* Top navrow */}
      <Box
        sx={{
          maxWidth: 1060,
          mx: 'auto',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          p: { xs: '10px 16px 8px', md: '18px 28px 12px' },
        }}
      >
        <Voltar redondo />
        <Typography
          component="h1"
          sx={{
            fontFamily: fonts.title,
            fontWeight: 800,
            fontSize: { xs: 21, md: 26 },
            color: c.navy,
            textShadow: '0 1px 0 #fff',
            flex: 1,
          }}
        >
          Detalhe da oferta
        </Typography>
        <ButtonBase
          onClick={seguir}
          aria-pressed={seguindo}
          aria-label={seguindo ? 'Deixar de seguir item' : 'Seguir item'}
          sx={{
            minWidth: 44,
            minHeight: 44,
            px: '12px',
            borderRadius: '22px',
            gap: '6px',
            fontSize: 13.5,
            fontWeight: 800,
            color: seguindo ? c.red : c.navy,
            background: seguindo ? 'linear-gradient(180deg, #fff5f4, #f7dfdc)' : 'linear-gradient(180deg, #ffffff, #f0ecdf)',
            boxShadow: seguindo ? sh.pressed : sh.raised,
            transition: 'transform .08s, box-shadow .08s',
            '&:active': { transform: 'translateY(3px)', boxShadow: sh.pressed },
          }}
        >
          <Icon name="heart" size={18} color={c.red} />
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{seguindo ? 'Seguindo' : 'Seguir'}</Box>
        </ButtonBase>
      </Box>

      <Box
        sx={{
          maxWidth: 1060,
          mx: 'auto',
          width: '100%',
          display: { xs: 'block', md: 'grid' },
          gridTemplateColumns: { md: '460px 1fr' },
          gap: { md: 4 },
          px: { xs: '16px', md: '28px' },
          pb: 4,
        }}
      >
        {/* Coluna 1: Etiqueta amarela grande + Encarte da loja */}
        <Box>
          {/* Etiqueta grande amarela inclinada */}
          <Box ref={refCardLista} className="skeuo-tag-big" data-lista-card-origem="" sx={{ mt: '4px' }}>
            <Box className="skeuo-tag-big-shape" sx={{ p: '22px 16px 16px' }}>
              <Box
                component="span"
                className="skeuo-hole"
                aria-hidden="true"
                sx={{ top: '10px !important', left: '50%', right: 'auto !important', ml: '-7px', width: '14px !important', height: '14px !important' }}
              />
              <Box sx={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <FotoOferta
                  o={o}
                  w={112}
                  h={112}
                  artW={80}
                  grande
                  imagensProduto={cat.imagensProduto}
                  contextoImagem={contextoImagemDoCatalogo(cat)}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontFamily: fonts.title,
                      fontWeight: 800,
                      fontSize: 23,
                      lineHeight: 1.05,
                      color: c.ink,
                      textShadow: '0 1px 0 rgba(255,255,255,.5)',
                    }}
                  >
                    {o.nome}
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b5600', mt: '4px' }}>
                    {rotuloValidade(o)}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: '6px', mt: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {pct > 0 && (
                      <Box
                        component="span"
                        sx={{
                          bgcolor: c.red,
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 800,
                          px: '8px',
                          py: '3px',
                          borderRadius: '6px',
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.4), 0 1px 1px rgba(0,0,0,.25)',
                        }}
                      >
                        −{pct}%
                      </Box>
                    )}
                    {temDesconto && (
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          height: 24,
                          px: '9px',
                          borderRadius: '12px',
                          fontSize: 12,
                          fontWeight: 800,
                          color: c.navy,
                          background: 'linear-gradient(180deg, #fff, #f1e8c4)',
                          boxShadow: sh.pill,
                        }}
                      >
                        Abaixo da média do bairro
                      </Box>
                    )}
                  </Box>
                </Box>
              </Box>

              {/* Linha de preço */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: '10px',
                  mt: '14px',
                  pt: '12px',
                  borderTop: '2px dashed rgba(150,100,0,.45)',
                  flexWrap: 'wrap',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                  <Box
                    component="span"
                    sx={{
                      fontFamily: fonts.hand,
                      fontSize: 28,
                      fontWeight: 700,
                      color: c.red,
                      lineHeight: 1,
                      mb: '6px',
                      transform: 'rotate(-4deg)',
                    }}
                  >
                    por
                  </Box>
                  <PrecoTag valor={o.preco} xl />
                </Box>
                <Box sx={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', pb: '4px' }}>
                  {refPreco != null && (
                    <Box component="s" sx={{ fontSize: 18, fontWeight: 800, color: c.red, textDecorationThickness: '3px' }}>
                      de {brl(refPreco)}
                    </Box>
                  )}
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      height: 24,
                      px: '9px',
                      borderRadius: '12px',
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: c.navy,
                      background: 'linear-gradient(180deg, #fff, #f1e8c4)',
                      boxShadow: sh.pill,
                    }}
                  >
                    {temDesconto ? `economia ${brl(economia)}` : `média ${brl(o.mediaBairro)}`}
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* Encarte da loja (capa de folheto) */}
          <Box className="skeuo-encarte" sx={{ mt: '22px' }}>
            <Box className="skeuo-encarte-back2" />
            <Box className="skeuo-encarte-back1" />
            <ButtonBase
              component={Link}
              to={`/mercado/${m.id}`}
              className="skeuo-encarte-sheet"
              aria-label={`Ver encarte da loja ${m.nome}`}
              sx={{
                width: '100%',
                minHeight: 118,
                textAlign: 'left',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                textDecoration: 'none',
                color: 'inherit',
                fontFamily: 'inherit',
              }}
            >
              <Box
                sx={{
                  width: 108,
                  flex: 'none',
                  position: 'relative',
                  background: `linear-gradient(180deg, #27549b, ${c.navy} 70%)`,
                  display: 'grid',
                  placeItems: 'center',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    right: -1,
                    top: 0,
                    bottom: 0,
                    width: 6,
                    background: 'linear-gradient(90deg, rgba(0,0,0,.18), rgba(255,255,255,0))',
                  },
                }}
              >
                {(() => {
                  const logoSrc = logoPublicoMercado(m) ?? logoDaLoja(m)?.logo;
                  if (logoSrc) {
                    return (
                      <Box
                        component="span"
                        aria-hidden="true"
                        sx={{
                          position: 'relative',
                          zIndex: 1,
                          width: 82,
                          height: 68,
                          borderRadius: '14px',
                          bgcolor: c.branco,
                          border: `1.5px solid ${c.borda}`,
                          p: '8px',
                          boxSizing: 'border-box',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: sh.raised,
                        }}
                      >
                        <Box
                          component="img"
                          src={logoSrc}
                          alt=""
                          loading="lazy"
                          sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                        />
                      </Box>
                    );
                  }
                  return <IconeLoja size={58} />;
                })()}
                <svg style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} viewBox="0 0 116 118" fill="none" aria-hidden="true">
                  <circle cx="58" cy="59" r="46" stroke="#fff" strokeOpacity=".14" strokeWidth="2" strokeDasharray="3 5" />
                </svg>
              </Box>

              <Box sx={{ p: '12px 26px 10px 14px', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '1.4px', fontWeight: 800, color: c.orange3, textTransform: 'uppercase' }}>
                  Encarte da loja
                </Typography>
                <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 20, lineHeight: 1.05, color: c.navy, mt: '3px' }}>
                  {m.nome}
                </Typography>
                <Typography sx={{ fontSize: 12, color: c.muted, fontWeight: 700, mt: '4px' }}>
                  {m.endereco}
                </Typography>
                <Box sx={{ display: 'flex', gap: '6px', mt: 'auto', pt: '8px', flexWrap: 'wrap' }}>
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      height: 24,
                      px: '9px',
                      borderRadius: '12px',
                      fontSize: 12,
                      fontWeight: 800,
                      color: c.navy,
                      background: 'linear-gradient(180deg, #eef3fb, #d9e4f5)',
                      boxShadow: sh.pill,
                    }}
                  >
                    <Icon name="map" size={13} color={c.navy} /> {distancia(distM)}
                  </Box>
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      height: 24,
                      px: '9px',
                      borderRadius: '12px',
                      fontSize: 12,
                      fontWeight: 800,
                      color: c.navy,
                      background: 'linear-gradient(180deg, #eef3fb, #d9e4f5)',
                      boxShadow: sh.pill,
                    }}
                  >
                    ~{minPe} min a pé
                  </Box>
                </Box>
              </Box>
              <span className="skeuo-encarte-fold" aria-hidden="true" />
            </ButtonBase>
          </Box>

          {/* Botão CTA no Desktop */}
          <Box sx={{ display: { xs: 'none', md: 'block' }, mt: 2.5 }}>
            <Button
              color="secondary"
              fullWidth
              onClick={() => adicionarALista()}
              startIcon={<Icon name="plus" size={20} color="#fff" />}
              sx={{ minHeight: 52, fontSize: 17, borderRadius: '14px', fontFamily: fonts.title, fontWeight: 800 }}
            >
              Adicionar à lista
            </Button>
          </Box>
        </Box>

        {/* Coluna 2: Confirmações, outra loja, contatos, aviso oficial e comentários */}
        <Box sx={{ mt: { xs: '18px', md: 0 } }}>
          {/* Card de confirmações dos vizinhos */}
          <Box
            sx={{
              p: '12px',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'linear-gradient(180deg, #fff, #f4f0e4)',
              boxShadow: sh.card,
            }}
          >
            <Box sx={{ display: 'flex', flex: 'none' }} aria-hidden="true">
              {[
                { l: 'M', bg: 'var(--orange-3)' },
                { l: 'R', bg: '#2a6fd0' },
                { l: 'J', bg: 'var(--green)' },
              ].map((av, idx) => (
                <Box
                  key={av.l}
                  component="span"
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    ml: idx === 0 ? 0 : '-8px',
                    border: '2px solid #fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#fff',
                    bgcolor: av.bg,
                    boxShadow: '0 1px 2px rgba(0,0,0,.3), inset 0 1px 0 rgba(255,255,255,.4)',
                  }}
                >
                  {av.l}
                </Box>
              ))}
            </Box>
            <Box sx={{ flex: 1, fontSize: 13, lineHeight: 1.2, color: c.ink }}>
              <Box component="b" sx={{ display: 'block', color: c.green, fontSize: 14 }}>
                {n} {n === 1 ? 'vizinho confirmou' : 'vizinhos confirmaram'}
              </Box>
              este preço hoje
            </Box>
            <Button
              color="success"
              size="compact"
              aria-pressed={dei}
              onClick={() => toggleJoinha(o)}
              startIcon={dei ? <Icon name="check" size={18} color="#fff" /> : <Art name="thumbs" w={19} />}
              sx={{ minHeight: 44, px: '14px', fontSize: 14, flex: 'none', whiteSpace: 'nowrap' }}
            >
              {dei ? 'Confirmado' : 'Valeu!'}
            </Button>
          </Box>

          {/* Outra loja com o mesmo produto */}
          {outraOferta && outraLoja && (
            <ButtonBase
              onClick={() => nav(`/oferta/${outraOferta.id}`)}
              sx={{
                mt: '12px',
                width: '100%',
                p: '10px 12px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'left',
                fontFamily: 'inherit',
                fontSize: 13,
                background: 'linear-gradient(180deg, #ece8db, #f6f2e8)',
                boxShadow: sh.inset,
                minHeight: 56,
              }}
            >
              <LogoLoja m={outraLoja} size={28} />
              <Box sx={{ flex: 1, lineHeight: 1.2, color: c.ink, minWidth: 0 }}>
                <Box component="b" sx={{ display: 'block', color: c.navy, fontSize: 13.5 }}>
                  {outraLoja.nome}
                </Box>
                Também tem aqui · {distancia(distanciaEfetiva(outraLoja))}
              </Box>
              <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 20, color: c.ink, flex: 'none' }}>
                {brl(outraOferta.preco)}
              </Typography>
            </ButtonBase>
          )}

          {/* Fonte, Autor, Contato e Reporte */}
          <Box sx={{ mt: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(o.anonima || o.autorId) && (
              <Box sx={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography component="span" sx={{ fontSize: 13.5, fontWeight: 800, width: 64, color: c.muted }}>Autor:</Typography>
                <AutorOferta o={o} />
                {flags.seguirColaboradores && !o.anonima && o.autorId && o.autorId !== 'usuario-atual' && colaborador(o.autorId) && (() => {
                  const col = colaborador(o.autorId)!;
                  const jaSegue = seguindoColaborador(col.id);
                  return (
                    <Button
                      variant={jaSegue ? 'outlined' : 'contained'}
                      color={jaSegue ? 'success' : 'primary'}
                      size="compact"
                      aria-pressed={jaSegue}
                      onClick={() => requireAuth(() => { toggleSeguirColaborador(col.id); }, `Entre na sua conta para seguir ${col.nome}.`)}
                      sx={{ minHeight: 36, px: '12px', fontSize: 13, borderRadius: '18px' }}
                    >
                      {jaSegue ? 'Seguindo' : 'Seguir'}
                    </Button>
                  );
                })()}
              </Box>
            )}

            <Box sx={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography component="span" sx={{ fontSize: 13.5, fontWeight: 800, width: 64, color: c.muted }}>Fonte:</Typography>
              {o.fonte === 'Comunidade' ? (
                <Box component="span" sx={SRC}><Icon name={fonteIcon} size={18} color={c.navy} /> Comunidade</Box>
              ) : o.fonteUrl ? (
                <ButtonBase
                  component="a"
                  href={o.fonteUrl.split(' – ')[0].trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={SRC}
                >
                  <Icon name={fonteIcon} size={18} color={c.navy} /> {rotuloFonte(o)}
                </ButtonBase>
              ) : (
                <>
                  {m.contato.instagram && (
                    <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'instagram', avisar)}><Icon name="insta" size={18} color={c.navy} /> Instagram</ButtonBase>
                  )}
                  {m.contato.site && (
                    <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'site', avisar)}><Icon name="globe" size={18} color={c.navy} /> Site</ButtonBase>
                  )}
                </>
              )}
            </Box>

            <Box sx={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography component="span" sx={{ fontSize: 13.5, fontWeight: 800, width: 64, color: c.muted }}>Contato:</Typography>
              <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'whatsapp', avisar)}><Icon name="chat" size={18} color={c.green} /> WhatsApp</ButtonBase>
              <ButtonBase sx={SRC} onClick={() => abrirContato(m, 'ligar', avisar)}><Icon name="phone" size={18} color={c.navy} /> Ligar</ButtonBase>
            </Box>

            <Button
              variant="outlined"
              color="error"
              size="compact"
              onClick={() => setReportar(true)}
              disabled={!!reportado}
              startIcon={<Art name="alert" w={20} />}
              sx={{ alignSelf: 'flex-start', mt: '2px', minHeight: 44 }}
            >
              {reportado ? 'Aviso enviado' : 'Acabou / Preço divergente'}
            </Button>
          </Box>

          {/* Aviso de responsabilidade OFICIAL completo */}
          <AvisoResponsabilidade variante="inline" sx={{ mt: '14px' }} />

          {/* Fotos e comentários da comunidade */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mt: 2.5 }}>
            <Typography variant="sec" component="h2" sx={{ fontSize: 20 }}>Fotos da comunidade</Typography>
            <Typography sx={{ fontSize: 13.5, color: c.navy, fontWeight: 800 }}>{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</Typography>
          </Box>

          {!comentarios.length && (
            <Typography sx={{ color: c.muted, fontSize: 15, fontWeight: 700, mt: 1.5 }}>
              Ainda não há fotos nem comentários nesta oferta. Seja o primeiro a contar como está na loja.
            </Typography>
          )}

          {comentarios.map((k, i) => (
            <Box
              key={k.id}
              sx={{
                display: 'flex',
                gap: '10px',
                mt: '10px',
                p: '10px 12px',
                borderRadius: '14px',
                bgcolor: c.paper,
                boxShadow: sh.card,
                ...(i > 0 && { mt: '8px' }),
              }}
            >
              {k.foto && (
                <Box sx={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', height: 84, width: 120, flex: 'none' }}>
                  <Art name={k.foto} w={120} h={84} />
                  <Selo tipo="comunidade" tamanho="compacto" />
                </Box>
              )}
              <Box sx={{ flex: 1, fontSize: 14.5, lineHeight: 1.3 }}>
                <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center', mb: '2px' }}>
                  <Art name="avatarAntonio" w={26} />
                  <b>{k.autor}</b>
                  <Box component="span" sx={{ fontSize: 12.5, color: c.muted }}>· {k.quando}</Box>
                </Box>
                “{k.texto}”
              </Box>
            </Box>
          ))}

          <Box sx={{ display: 'flex', gap: '8px', mt: 2 }}>
            <TextField
              fullWidth
              value={comentario}
              onChange={(ev) => setComentario(ev.target.value)}
              placeholder="Comente: tem estoque? preço certo?"
              slotProps={{ htmlInput: { 'aria-label': 'Escrever comentário', maxLength: 280 } }}
            />
            <Button size="compact" sx={{ flex: 'none', px: 2.5, minHeight: 48 }} onClick={comentar} disabled={!comentario.trim()}>
              Enviar
            </Button>
          </Box>
        </Box>
      </Box>

      <Dialog open={reportar} onClose={() => setReportar(false)} fullWidth>
        <DialogTitle>O que aconteceu?</DialogTitle>
        <DialogContent>
          <RadioGroup value={motivo} onChange={(ev) => setMotivo(ev.target.value as MotivoReporte)}>
            <FormControlLabel value="acabou" control={<Radio />} label="Acabou o estoque" sx={{ minHeight: 48, '& .MuiFormControlLabel-label': { fontSize: 16, fontWeight: 700 } }} />
            <FormControlLabel value="divergente" control={<Radio />} label="O preço na loja é outro" sx={{ minHeight: 48, '& .MuiFormControlLabel-label': { fontSize: 16, fontWeight: 700 } }} />
            <FormControlLabel value="outro" control={<Radio />} label="Outro erro (foto, nome ou loja errados)" sx={{ minHeight: 48, '& .MuiFormControlLabel-label': { fontSize: 16, fontWeight: 700 } }} />
          </RadioGroup>
          {motivo === 'divergente' && (
            <TextField fullWidth label="Qual preço você viu? (opcional)" value={precoVisto} onChange={(ev) => setPrecoVisto(ev.target.value)} inputMode="decimal" sx={{ mt: 1 }} />
          )}
          {motivo === 'outro' && (
            <TextField
              fullWidth
              multiline
              minRows={3}
              required
              label="Conte o que está errado"
              value={descricaoOutro}
              onChange={(ev) => setDescricaoOutro(ev.target.value.slice(0, LIMITE_TEXTO_REPORTE))}
              helperText={`${descricaoOutro.length}/${LIMITE_TEXTO_REPORTE}`}
              slotProps={{
                htmlInput: { maxLength: LIMITE_TEXTO_REPORTE },
                formHelperText: { sx: { textAlign: 'right', mr: 0 } },
              }}
              sx={{ mt: 1 }}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" size="compact" onClick={() => setReportar(false)}>Cancelar</Button>
          <Button size="compact" onClick={enviarReporte} disabled={!podeEnviarReporte}>Enviar aviso</Button>
        </DialogActions>
      </Dialog>
    </Tela>
  );
}
