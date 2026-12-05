import { Box, Button, ButtonBase, Collapse, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../config/useFeatureFlag';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { UnidadeOfertaAgrupada } from '../data/agruparOfertas';
import type { Oferta } from '../data/types';
import { precoAnterior, rotuloValidade } from '../data/ofertasCatalogo';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { brl, distancia } from '../data/util';
import { c, fonts, sh } from '../theme';
import { AutorOferta } from './AutorOferta';
import { BotaoListaOferta } from './BotaoListaOferta';
import { Art, FotoOferta, Icon, IconeLoja, PrecoTag } from './ui';

/** Cartão de oferta da Home: etiqueta de gôndola amarela com entalhe + canhoto creme */
export function CartaoOferta({
  o,
  outrasUnidades = [],
}: {
  o: Oferta;
  outrasUnidades?: UnidadeOfertaAgrupada[];
}) {
  const { mercado, e, toggleJoinha, confirmacoes, cat } = useApp();
  const [unidadesAbertas, setUnidadesAbertas] = useState(false);
  const { distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const m = mercado(o.mercadoId);
  const dei = !!e.joinhas[o.id];
  const n = confirmacoes(o);
  const distM = m ? distanciaEfetiva(m) : 0;
  const ref = precoAnterior(o);
  const temDesconto = ref != null;
  const pct = ref != null ? Math.round(((ref - o.preco) / ref) * 100) : 0;

  return (
    <Box className="skeuo-ticket" data-lista-card-origem="">
      <Box className="skeuo-ticket-body" sx={{ '--ny': '114px' } as Record<string, string>}>
        {/* Parte amarela: etiqueta de preço */}
        <ButtonBase
          className="skeuo-tag"
          onClick={() => guard('verDetalhe', () => nav(`/oferta/${o.id}`), 'Entre para ver os detalhes desta oferta.')}
          aria-label={`Ver oferta: ${o.nome}, ${brl(o.preco)}`}
          sx={{
            width: '100%',
            height: 114,
            px: '12px',
            pt: '12px',
            pb: '10px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            textAlign: 'left',
            gap: '12px',
            fontFamily: 'inherit',
          }}
        >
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
            <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#6b5600', mt: '2px' }}>
              {rotuloValidade(o)}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px', mt: '4px', flexWrap: 'wrap' }}>
              <PrecoTag valor={o.preco} />
              <BotaoListaOferta o={o} />
              {temDesconto && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '3px', pb: '4px' }}>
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
            </Box>
          </Box>
        </ButtonBase>

        {/* Parte inferior creme: mercado, distância, botão Valeu! e confirmações */}
        <Box className="skeuo-stub" sx={{ px: '12px', pt: '10px', pb: '12px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 800, fontSize: 13.5, color: c.navy, minWidth: 0 }}>
              <IconeLoja size={22} />
              <Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m?.nome ?? m?.nomeCurto}
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 'none' }}>
              {outrasUnidades.length > 0 && (
                <ButtonBase
                  onClick={() => setUnidadesAbertas((v) => !v)}
                  aria-expanded={unidadesAbertas}
                  sx={{
                    height: 25,
                    px: '9px',
                    borderRadius: '12px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: c.navy,
                    background: 'linear-gradient(180deg, #ffffff, #eef3fb)',
                    boxShadow: sh.pill,
                    whiteSpace: 'nowrap',
                  }}
                >
                  e mais {outrasUnidades.length} {outrasUnidades.length === 1 ? 'unidade' : 'unidades'}
                </ButtonBase>
              )}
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
                }}
              >
                <Icon name="map" size={13} color={c.navy} />
                {distancia(distM)}
              </Box>
            </Box>
          </Box>

          <Collapse in={unidadesAbertas && outrasUnidades.length > 0}>
            <Box sx={{ mt: '6px', pl: '29px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {outrasUnidades.map((u) => (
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
                  <span>{u.nomeMercado}</span>
                  <span>{distancia(u.distM)}</span>
                </Box>
              ))}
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

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', mt: '9px' }}>
            <Button
              color="success"
              size="compact"
              aria-pressed={dei}
              onClick={() => toggleJoinha(o)}
              startIcon={dei ? <Icon name="check" size={18} color="#fff" /> : <Art name="thumbs" w={20} />}
              sx={{
                minHeight: 44,
                px: '14px',
                fontSize: 14.5,
                whiteSpace: 'nowrap',
                flex: 'none',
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
                fontSize: 13,
                lineHeight: 1.15,
                textAlign: 'left',
              }}
            >
              <Icon name="check" size={18} color={c.green} />
              <span>
                {n} {n === 1 ? 'vizinho confirmou' : 'vizinhos confirmaram'}
              </span>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
