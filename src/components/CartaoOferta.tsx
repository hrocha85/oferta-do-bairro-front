import { Box, Button, ButtonBase, Collapse, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../config/useFeatureFlag';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useConfirmacoes } from '../data/useConfirmacoes';
import { useApp } from '../data/store';
import type { UnidadeOfertaAgrupada } from '../data/agruparOfertas';
import type { Oferta } from '../data/types';
import { ofertaNaLista } from '../data/listaOferta';
import { precoAnterior } from '../data/ofertasCatalogo';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { brl, distancia } from '../data/util';
import { c, fonts, sh } from '../theme';
import { AutorOferta } from './AutorOferta';
import { BotaoListaOferta } from './BotaoListaOferta';
import { SelosOferta } from './SelosOferta';
import { TamanhoOferta } from './TamanhoOferta';
import { Art, FotoOferta, Icon, LogoLoja, PrecoTag } from './ui';

/** Cartão de oferta da Home: etiqueta de gôndola amarela com entalhe + canhoto creme */
export function CartaoOferta({
  o,
  outrasUnidades = [],
}: {
  o: Oferta;
  outrasUnidades?: UnidadeOfertaAgrupada[];
}) {
  const { mercado, e, toggleJoinha, cat } = useApp();
  const [unidadesAbertas, setUnidadesAbertas] = useState(false);
  const { distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const m = mercado(o.mercadoId);
  const naLista = ofertaNaLista(e.lista, o);
  const dei = !!e.joinhas[o.id];
  const n = useConfirmacoes(o.id, o.confirmacoes);
  const distM = m ? distanciaEfetiva(m) : 0;
  const ref = precoAnterior(o);
  const temDesconto = ref != null;
  const pct = ref != null ? Math.round(((ref - o.preco) / ref) * 100) : 0;

  const abrirDetalhe = () =>
    guard('verDetalhe', () => nav(`/oferta/${o.id}`), 'Entre para ver os detalhes desta oferta.');

  return (
    <Box className="skeuo-ticket" data-lista-card-origem="" sx={{ minWidth: 0, maxWidth: '100%' }}>
      <Box className="skeuo-ticket-body" sx={{ minWidth: 0, maxWidth: '100%' }}>
        {/* Parte amarela: etiqueta de preço (overlay ButtonBase evita <button> aninhado com BotaoListaOferta) */}
        <Box
          className="skeuo-tag"
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            // Altura flexível: a parte amarela cresce com o conteúdo (tamanho, selos, "Na lista"),
            // para o preço nunca ficar cortado pela parte branca. O mínimo mantém o visual de antes.
            minHeight: o.campanha ? 136 : 114,
            px: '12px',
            pt: '12px',
            pb: '10px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            textAlign: 'left',
            gap: '12px',
            fontFamily: 'inherit',
            cursor: 'pointer',
          }}
        >
          <ButtonBase
            onClick={abrirDetalhe}
            aria-label={`Ver oferta: ${o.nome}, ${brl(o.preco)}`}
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              borderRadius: 'inherit',
            }}
          />
          <span className="skeuo-hole" aria-hidden="true" />
          <FotoOferta
            o={o}
            w={88}
            h={84}
            artW={62}
            imagensProduto={cat.imagensProduto}
            contextoImagem={contextoImagemDoCatalogo(cat)}
          />
          <Box sx={{ flex: 1, minWidth: 0, pr: '14px' }}>
            <Typography
              sx={{
                fontFamily: fonts.title,
                fontWeight: 700,
                fontSize: 17,
                color: c.ink,
                lineHeight: 1.08,
                mt: '1px',
                textShadow: '0 1px 0 rgba(255,255,255,.5)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {o.nome}
            </Typography>
            <TamanhoOferta o={o} compacto />
            <SelosOferta o={o} mercado={m} compacto />
            {naLista && (
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  mt: '3px',
                  bgcolor: c.verde,
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 800,
                  px: '6px',
                  py: '1px',
                  borderRadius: '6px',
                  lineHeight: 1.2,
                }}
              >
                Na lista
              </Box>
            )}
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px', mt: '4px', flexWrap: 'nowrap', minWidth: 0 }}>
              <PrecoTag valor={o.preco} />
              {temDesconto && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '3px', pb: '4px', flex: '0 1 auto', minWidth: 0 }}>
                  <Box
                    component="s"
                    sx={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: c.red,
                      textDecorationThickness: '2px',
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    de {brl(ref!)}
                  </Box>
                  {pct > 0 && (
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        alignSelf: 'flex-start',
                        bgcolor: c.red,
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 800,
                        px: '6px',
                        py: '2px',
                        borderRadius: '6px',
                        lineHeight: 1.1,
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.4), 0 1px 1px rgba(0,0,0,.25)',
                      }}
                    >
                      −{pct}%
                    </Box>
                  )}
                </Box>
              )}
              <Box sx={{ position: 'relative', zIndex: 2 }}>
                <BotaoListaOferta o={o} />
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Parte inferior creme: mercado, distância, botão Valeu! e confirmações */}
        <Box className="skeuo-stub" sx={{ px: '12px', pt: '10px', pb: '12px', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 8px' }}>
            <ButtonBase
              onClick={(ev) => {
                ev.stopPropagation();
                if (!m) return;
                nav(`/mercado/${m.id}`);
              }}
              aria-label="Ver informações da loja"
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '7px',
                fontWeight: 800,
                fontSize: 13.5,
                color: c.navy,
                fontFamily: 'inherit',
                textAlign: 'left',
                minWidth: 0,
                flex: '1 1 10rem',
                maxWidth: '100%',
                borderRadius: '10px',
                py: '2px',
                px: '2px',
                mx: '-2px',
                '&:hover': { bgcolor: 'rgba(13,42,92,.04)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0, flex: 1 }}>
                <LogoLoja m={m} size={24} />
                <Box
                  component="span"
                  sx={{
                    minWidth: 0,
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m?.nome ?? m?.nomeCurto}
                </Box>
              </Box>
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  height: 25,
                  px: '9px',
                  borderRadius: '12px',
                  fontSize: 12.5,
                  fontWeight: 800,
                  color: c.navy,
                  background: 'linear-gradient(180deg, #eef3fb, #d9e4f5)',
                  boxShadow: sh.pill,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <Icon name="map" size={13} color={c.navy} />
                {distancia(distM)}
              </Box>
            </ButtonBase>
            {outrasUnidades.length > 0 && (
              <ButtonBase
                onClick={(ev) => {
                  ev.stopPropagation();
                  setUnidadesAbertas((v) => !v);
                }}
                aria-expanded={unidadesAbertas}
                sx={{
                  height: 25,
                  px: { xs: '7px', sm: '9px' },
                  borderRadius: '12px',
                  fontSize: { xs: 10.5, sm: 11.5 },
                  fontWeight: 800,
                  color: c.navy,
                  background: 'linear-gradient(180deg, #ffffff, #eef3fb)',
                  boxShadow: sh.pill,
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  flexShrink: 0,
                }}
              >
                e mais {outrasUnidades.length}
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {outrasUnidades.length === 1 ? '\u00a0unidade' : '\u00a0unidades'}
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  {'\u00a0un.'}
                </Box>
              </ButtonBase>
            )}
          </Box>

          <Collapse in={unidadesAbertas && outrasUnidades.length > 0}>
            <Box sx={{ mt: '6px', pl: '29px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {outrasUnidades.map((u) => {
                const um = mercado(u.mercadoId);
                return (
                  <Box
                    key={u.ofertaId}
                    component="button"
                    type="button"
                    onClick={() => guard('verDetalhe', () => nav(`/oferta/${u.ofertaId}`), 'Entre para ver os detalhes desta oferta.')}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      border: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                      font: 'inherit',
                      color: c.cinza,
                      fontSize: 12.5,
                      fontWeight: 700,
                      textAlign: 'left',
                      p: 0,
                      minHeight: 32,
                    }}
                  >
                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      <LogoLoja m={um} size={18} />
                      <span>{u.nomeMercado}</span>
                    </Box>
                    <span>{distancia(u.distM)}</span>
                  </Box>
                );
              })}
            </Box>
          </Collapse>

          {(o.anonima || o.autorId || o.emRevisao) && (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', mt: '4px', flexWrap: 'wrap' }}>
              {(o.anonima || o.autorId) ? <AutorOferta o={o} compacto /> : <span />}
              {o.emRevisao && (
                <Box
                  component="span"
                  sx={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: c.laranjaTexto,
                    bgcolor: c.laranjaClaro,
                    border: `1px solid ${c.laranja}`,
                    borderRadius: '99px',
                    px: '7px',
                    py: '1.5px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Em revisão
                </Box>
              )}
            </Box>
          )}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              mt: '9px',
              flexWrap: 'wrap',
              minWidth: 0,
            }}
          >
            <Button
              color="success"
              size="compact"
              aria-pressed={dei}
              onClick={() => toggleJoinha(o)}
              startIcon={dei ? <Icon name="check" size={18} color="#fff" /> : <Art name="thumbs" w={20} />}
              sx={{
                minHeight: 44,
                px: { xs: '10px', sm: '14px' },
                fontSize: { xs: 13.5, sm: 14.5 },
                whiteSpace: 'nowrap',
                flex: '0 1 auto',
                minWidth: 0,
              }}
            >
              {dei ? 'Você confirmou' : 'Valeu! (Joinha)'}
            </Button>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                color: c.green,
                fontWeight: 800,
                fontSize: { xs: 12, sm: 13 },
                lineHeight: 1.15,
                textAlign: 'left',
                minWidth: 0,
                flex: '1 1 8rem',
                justifyContent: { xs: 'flex-start', sm: 'flex-end' },
              }}
            >
              <Box sx={{ flex: 'none' }}>
                <Icon name="check" size={18} color={c.green} />
              </Box>
              <Box component="span" sx={{ minWidth: 0 }}>
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {n} {n === 1 ? 'vizinho confirmou' : 'vizinhos confirmaram'}
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  {n} {n === 1 ? 'confirmou' : 'confirmaram'}
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
