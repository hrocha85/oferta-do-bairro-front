import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CartaoOfertaDeslizavel } from '../components/CartaoOfertaDeslizavel';
import { Tela } from '../components/Layout';
import { Art, FotoOferta, Icon, LogoLoja, PrecoTag } from '../components/ui';
import { useFeatureFlags, usePermissions } from '../config/useFeatureFlag';
import { contextoImagemDoCatalogo } from '../data/contextoImagemCatalogo';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { precoAnterior, rotuloValidade } from '../data/ofertasCatalogo';
import { useApp } from '../data/store';
import type { Categoria, Oferta } from '../data/types';
import { useOfertasFiltradas, type OrdemOfertas } from '../data/useOfertasFiltradas';
import { brl, distancia } from '../data/util';
import { useAdicionarOfertaLista } from '../lista/useAdicionarOfertaLista';
import { c, fonts, sh } from '../theme';

interface RegistroAcaoRapida {
  ofertaId: string;
  nome: string;
  acao: 'adicionar' | 'ocultar';
  adicionouNaLista: boolean;
}

function temDialogoVisivel(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  const dialogos = document.querySelectorAll<HTMLElement>('[role="dialog"]');
  for (const el of dialogos) {
    if (el.getAttribute('aria-hidden') === 'true') continue;
    if (el.closest('[aria-hidden="true"], .MuiModal-hidden')) continue;
    const estilo = window.getComputedStyle(el);
    if (
      estilo.display === 'none' ||
      estilo.visibility === 'hidden' ||
      estilo.visibility === 'collapse' ||
      estilo.opacity === '0'
    ) {
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    return true;
  }
  return false;
}

function IconeDesfazer({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function CardGrandeOferta({ o, interativo = true }: { o: Oferta; interativo?: boolean }) {
  const { cat, mercado } = useApp();
  const { distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const m = mercado(o.mercadoId);
  const distM = m ? distanciaEfetiva(m) : 0;
  const ref = precoAnterior(o);
  const temDesconto = ref != null;
  const pct = ref != null ? Math.round(((ref - o.preco) / ref) * 100) : 0;

  return (
    <Box
      className="skeuo-ticket"
      data-lista-card-origem={interativo ? '' : undefined}
      sx={{ width: '100%', maxWidth: 420, mx: 'auto' }}
    >
      <Box
        sx={{
          borderRadius: '22px',
          overflow: 'hidden',
          bgcolor: c.paper,
          border: `1.5px solid ${c.borda}`,
          boxShadow: sh.card,
        }}
      >
        {/* Área da imagem do produto */}
        <Box
          className="skeuo-tag"
          sx={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            px: '18px',
            pt: '22px',
            pb: '18px',
            gap: '12px',
          }}
        >
          <span className="skeuo-hole" aria-hidden="true" />
          <FotoOferta
            o={o}
            w={200}
            h={172}
            artW={132}
            imagensProduto={cat.imagensProduto}
            contextoImagem={contextoImagemDoCatalogo(cat)}
          />
          <Box sx={{ width: '100%', textAlign: 'center' }}>
            <Typography
              component="h2"
              sx={{
                fontFamily: fonts.title,
                fontWeight: 800,
                fontSize: { xs: 21, sm: 23 },
                color: c.ink,
                lineHeight: 1.12,
                textShadow: '0 1px 0 rgba(255,255,255,.55)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {o.nome}
            </Typography>
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.laranjaTexto, mt: '4px' }}>
              {rotuloValidade(o)}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <PrecoTag valor={o.preco} xl />
            {temDesconto && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
                <Box
                  component="s"
                  sx={{
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: c.red,
                    textDecorationThickness: '2px',
                    lineHeight: 1.1,
                  }}
                >
                  de {brl(ref!)}
                </Box>
                {pct > 0 && (
                  <Box
                    component="span"
                    sx={{
                      bgcolor: c.red,
                      color: c.branco,
                      fontSize: 12,
                      fontWeight: 800,
                      px: '7px',
                      py: '2px',
                      borderRadius: '6px',
                      lineHeight: 1.1,
                    }}
                  >
                    −{pct}%
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </Box>

        {/* Rodapé do card: logo + nome da loja + distância */}
        <Box
          className="skeuo-stub"
          sx={{
            px: '16px',
            py: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
            <LogoLoja m={m} size={32} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, fontSize: 15, color: c.navy, lineHeight: 1.15 }} noWrap>
                {m?.nome ?? m?.nomeCurto ?? 'Loja local'}
              </Typography>
              <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.muted }}>
                {distancia(distM)}
              </Typography>
            </Box>
          </Box>

          {interativo && (
            <ButtonBase
              onClick={(ev) => {
                ev.stopPropagation();
                guard('verDetalhe', () => nav(`/oferta/${o.id}`), 'Entre para ver os detalhes desta oferta.');
              }}
              sx={{
                flex: 'none',
                px: '12px',
                minHeight: 38,
                borderRadius: '99px',
                fontFamily: 'inherit',
                fontSize: 13,
                fontWeight: 800,
                color: c.navy,
                bgcolor: c.azulClaro,
                boxShadow: sh.pill,
              }}
            >
              Detalhes
            </ButtonBase>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default function ModoRapido() {
  const { oferta, set, ocultarOferta, restaurarOferta, avisar } = useApp();
  const adicionarOfertaLista = useAdicionarOfertaLista();
  const flags = useFeatureFlags();
  const nav = useNavigate();
  const [params] = useSearchParams();

  const q = params.get('q') ?? '';
  const categoria = params.get('cat') as Categoria | null;
  const lojaSelecionada = params.get('loja');
  const abaSeguindo = flags.seguirColaboradores && params.get('aba') === 'seguindo';
  const ordemParam = params.get('ordem');
  const ordemUsuario: OrdemOfertas | null =
    ordemParam === 'preco' || ordemParam === 'recentes' || ordemParam === 'distancia'
      ? ordemParam
      : null;

  const { lista } = useOfertasFiltradas({
    q,
    categoria,
    lojaSelecionada,
    abaSeguindo,
    ordemUsuario,
  });

  // Congela a fila da sessão para manter o contador "N de M" e permitir desfazer.
  const [filaIds] = useState<string[]>(() => lista.map((item) => item.oferta.id));
  const [indice, setIndice] = useState(0);
  const [historico, setHistorico] = useState<RegistroAcaoRapida[]>([]);
  const pilhaRef = useRef<HTMLDivElement>(null);

  const total = filaIds.length;
  const ofertaAtual = indice < total ? oferta(filaIds[indice]) : undefined;
  const proximasOfertas = filaIds
    .slice(indice + 1, indice + 3)
    .map((id) => oferta(id))
    .filter((o): o is Oferta => !!o);

  const voltarHome = useCallback(() => {
    const p = new URLSearchParams(params);
    p.delete('ordem');
    const qs = p.toString();
    nav(qs ? `/?${qs}` : '/');
  }, [nav, params]);

  const adicionarAtual = useCallback(
    (cardOrigem?: HTMLElement | null): boolean => {
      if (!ofertaAtual) return false;
      const origem =
        cardOrigem ??
        (pilhaRef.current?.querySelector('[data-lista-card-origem]') as HTMLElement | null);
      const res = adicionarOfertaLista(ofertaAtual, origem);
      if (!res.permitido) return false;
      setHistorico((h) => [
        ...h,
        {
          ofertaId: ofertaAtual.id,
          nome: ofertaAtual.nome,
          acao: 'adicionar',
          adicionouNaLista: res.adicionou,
        },
      ]);
      setIndice((i) => i + 1);
      return true;
    },
    [ofertaAtual, adicionarOfertaLista],
  );

  const ocultarAtual = useCallback(() => {
    if (!ofertaAtual) return;
    ocultarOferta(ofertaAtual.id);
    setHistorico((h) => [
      ...h,
      {
        ofertaId: ofertaAtual.id,
        nome: ofertaAtual.nome,
        acao: 'ocultar',
        adicionouNaLista: false,
      },
    ]);
    setIndice((i) => i + 1);
    avisar('Oferta ocultada');
  }, [ofertaAtual, ocultarOferta, avisar]);

  const desfazerUltima = useCallback(() => {
    if (historico.length === 0) return;
    const ultima = historico[historico.length - 1];
    setHistorico((h) => h.slice(0, -1));
    if (ultima.acao === 'ocultar') {
      restaurarOferta(ultima.ofertaId);
    } else if (ultima.adicionouNaLista) {
      set((s) => ({
        ...s,
        lista: s.lista.filter((item) => item.texto !== ultima.nome),
      }));
    }
    setIndice((i) => Math.max(0, i - 1));
    avisar('Última ação desfeita');
  }, [historico, restaurarOferta, set, avisar]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const alvo = ev.target as HTMLElement | null;
      if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable)) {
        return;
      }
      if (temDialogoVisivel()) return;

      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        ocultarAtual();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        adicionarAtual();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ocultarAtual, adicionarAtual]);

  const terminou = !ofertaAtual;

  return (
    <Tela aba="/">
      <Box
        sx={{
          maxWidth: 560,
          width: '100%',
          mx: 'auto',
          px: { xs: '16px', sm: '24px' },
          py: { xs: '12px', md: '20px' },
          pb: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          flex: 1,
        }}
      >
        {/* Barra superior: voltar, título e contador N de M */}
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            mb: '16px',
          }}
        >
          <ButtonBase
            onClick={voltarHome}
            aria-label="Voltar para a Home"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              minHeight: 44,
              px: '12px',
              borderRadius: '99px',
              bgcolor: c.paper,
              border: `1.5px solid ${c.borda}`,
              boxShadow: sh.raised,
              color: c.navy,
              fontFamily: 'inherit',
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            <Icon name="back" size={18} color={c.navy} />
            Voltar
          </ButtonBase>

          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.title,
              fontWeight: 800,
              fontSize: { xs: 20, sm: 22 },
              color: c.navy,
              textAlign: 'center',
            }}
          >
            Modo rápido
          </Typography>

          <Box
            aria-live="polite"
            sx={{
              minHeight: 36,
              px: '12px',
              borderRadius: '99px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: c.azulClaro,
              color: c.navy,
              fontWeight: 800,
              fontSize: 13.5,
              boxShadow: sh.pill,
              whiteSpace: 'nowrap',
            }}
          >
            {terminou ? `${total} de ${total}` : `${indice + 1} de ${total}`}
          </Box>
        </Box>

        {terminou ? (
          <Box
            sx={{
              width: '100%',
              maxWidth: 420,
              textAlign: 'center',
              py: 4,
              px: 3,
              mt: 2,
              background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`,
              boxShadow: sh.card,
              borderRadius: '22px',
              border: `1.5px solid ${c.borda}`,
            }}
          >
            <Art name="neighbors" w={140} h={84} semSelo />
            <Typography
              component="h2"
              sx={{
                fontFamily: fonts.title,
                fontWeight: 800,
                fontSize: 23,
                color: c.navy,
                mt: 2,
              }}
            >
              Você viu todas as ofertas
            </Typography>
            <Typography sx={{ color: c.muted, fontSize: 15, mt: 0.75 }}>
              Confira sua lista de compras ou volte para a Home para explorar outras categorias.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px', mt: 2.5 }}>
              <Button
                variant="contained"
                size="compact"
                onClick={voltarHome}
                sx={{ minHeight: 48, borderRadius: '24px' }}
              >
                Voltar à Home
              </Button>
              {historico.length > 0 && (
                <Button
                  variant="outlined"
                  size="compact"
                  onClick={desfazerUltima}
                  startIcon={<IconeDesfazer size={18} />}
                  sx={{ minHeight: 44, borderRadius: '22px' }}
                >
                  Desfazer última ação
                </Button>
              )}
            </Box>
          </Box>
        ) : (
          <>
            {/* Pilha de cards */}
            <Box
              ref={pilhaRef}
              sx={{
                position: 'relative',
                width: '100%',
                maxWidth: 420,
                mt: '4px',
                mb: '22px',
              }}
            >
              {/* Próximos cards espiando atrás */}
              {proximasOfertas
                .slice()
                .reverse()
                .map((prox, idxRev) => {
                  const profundidade = proximasOfertas.length - idxRev;
                  return (
                    <Box
                      key={prox.id}
                      aria-hidden="true"
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                        transform: `translateY(${profundidade * 10}px) scale(${1 - profundidade * 0.04})`,
                        opacity: 1 - profundidade * 0.22,
                        zIndex: 0,
                      }}
                    >
                      <CardGrandeOferta o={prox} interativo={false} />
                    </Box>
                  );
                })}

              {/* Card ativo no topo da pilha */}
              <Box sx={{ position: 'relative', zIndex: 2 }}>
                <CartaoOfertaDeslizavel
                  key={ofertaAtual.id}
                  mostrarFundo={false}
                  sairAoDireita
                  onDeslizarDireita={(cardOrigem) => adicionarAtual(cardOrigem)}
                  onDeslizarEsquerda={ocultarAtual}
                >
                  <CardGrandeOferta o={ofertaAtual} />
                </CartaoOfertaDeslizavel>
              </Box>
            </Box>

            {/* Botões acessíveis abaixo da pilha */}
            <Box
              role="group"
              aria-label="Ações da oferta"
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: { xs: '10px', sm: '14px' },
                width: '100%',
                maxWidth: 420,
                mt: '6px',
              }}
            >
              <ButtonBase
                onClick={ocultarAtual}
                aria-label="Ocultar oferta"
                sx={{
                  flex: 1,
                  minHeight: 54,
                  px: '12px',
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  fontFamily: fonts.title,
                  fontWeight: 800,
                  fontSize: 16,
                  color: c.grafite,
                  bgcolor: c.paper,
                  border: `2px solid ${c.borda}`,
                  boxShadow: sh.raised,
                  transition: 'transform .08s, box-shadow .08s',
                  '&:active': { transform: 'translateY(2px)', boxShadow: sh.pressed },
                }}
              >
                <Icon name="x" size={18} color={c.muted} />
                <span>Ocultar</span>
              </ButtonBase>

              <ButtonBase
                onClick={desfazerUltima}
                disabled={historico.length === 0}
                aria-label="Desfazer última ação"
                title="Desfazer última ação"
                sx={{
                  flex: 'none',
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  color: historico.length > 0 ? c.navy : c.muted,
                  bgcolor: c.paper2,
                  border: `2px solid ${c.borda}`,
                  boxShadow: historico.length > 0 ? sh.raised : 'none',
                  opacity: historico.length > 0 ? 1 : 0.48,
                  transition: 'transform .08s, opacity .12s',
                  '&:active': historico.length > 0 ? { transform: 'translateY(2px)', boxShadow: sh.pressed } : undefined,
                }}
              >
                <IconeDesfazer size={22} />
              </ButtonBase>

              <ButtonBase
                onClick={() => adicionarAtual()}
                aria-label="Adicionar à lista"
                sx={{
                  flex: 1,
                  minHeight: 54,
                  px: '12px',
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  fontFamily: fonts.title,
                  fontWeight: 800,
                  fontSize: 16,
                  color: c.branco,
                  background: `linear-gradient(180deg, ${c.green2}, ${c.green3})`,
                  boxShadow: sh.raised,
                  transition: 'transform .08s, box-shadow .08s',
                  '&:active': { transform: 'translateY(2px)', boxShadow: sh.pressed },
                }}
              >
                <Icon name="check" size={18} color={c.branco} />
                <span>Adicionar</span>
              </ButtonBase>
            </Box>

            <Typography
              sx={{
                fontSize: 12.5,
                fontWeight: 700,
                color: c.muted,
                mt: '12px',
                textAlign: 'center',
              }}
            >
              Deslize para os lados ou use as setas ← e → do teclado
            </Typography>
          </>
        )}
      </Box>
    </Tela>
  );
}
