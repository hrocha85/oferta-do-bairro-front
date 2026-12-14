import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Menu, MenuItem, Typography, useMediaQuery, type Theme } from '@mui/material';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../config/useFeatureFlag';
import { Tela } from '../components/Layout';
import { PainelArrastavel } from '../components/PainelArrastavel';
import { SeloLojaVerificada } from '../components/SeloLojaVerificada';
import { Icon, LogoLoja, LojaArt } from '../components/ui';
import { contagemMercadosApi } from '../data/api';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { Categoria, Oferta } from '../data/types';
import { useApiQuery } from '../data/useApiQuery';
import { CENTRO_SANTOS, distancia, norm } from '../data/util';
import { abrirContato } from '../components/contato';
import { c } from '../theme';

const MapaInterativo = lazy(() => import('../components/MapaInterativo'));

const NOMES_CAT: Record<Categoria, string> = { hortifruti: 'Hortifrúti', acougue: 'Açougue', limpeza: 'Limpeza', mercearia: 'Mercearia' };

export default function Mapa() {
  const { cat, ofertas, e, avisar } = useApp();
  const { coords, temLocalizacao, status: statusGeo, solicitar, distanciaEfetiva } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const [selId, setSelId] = useState<string | null>(null);
  const [selSeq, setSelSeq] = useState(0);
  // Padrão "Todos": o mapa mostra todas as lojas. "Até 1 km" é um filtro que o usuário escolhe.
  const [ate1km, setAte1km] = useState(false);
  const [painelAberto, setPainelAberto] = useState(false);
  const [alturaPainel, setAlturaPainel] = useState(96);
  const [aberto, setAberto] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState('');
  const isCompacto = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'));
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const carrosselRef = useRef<HTMLDivElement>(null);

  const selecionarLoja = useCallback((id: string) => {
    setSelId(id);
    setSelSeq((s) => s + 1);
  }, []);
  // Tocar num pino também abre o painel, para mostrar o card da loja
  const selecionarPino = useCallback((id: string) => {
    selecionarLoja(id);
    setPainelAberto(true);
  }, [selecionarLoja]);

  // Contagem de ofertas por mercado calculada pela API; sem API (ou enquanto carrega/falha) vale o cálculo local.
  const contagemApi = useApiQuery(
    `${q.trim()}|${categoria ?? ''}|${ate1km}|${aberto}`,
    (s) => contagemMercadosApi({ q, categoria, ateM: !temLocalizacao && ate1km ? 1000 : undefined, abertoAgora: aberto }, s),
  );

  const visiveis = useMemo(() => {
    const lista = cat.mercados
      // sem coordenadas a loja não tem como aparecer no mapa nem ter distância
      .filter((m) => typeof m.lat === 'number' && typeof m.lng === 'number')
      .map((m) => {
        const contar = (osLista: Oferta[]) => {
          let os = osLista.filter((o) => o.mercadoId === m.id);
          if (categoria) os = os.filter((o) => o.categoria === categoria);
          const t = norm(q.trim());
          const casaNome = !t || norm(m.nome).includes(t);
          if (t && !casaNome) os = os.filter((o) => norm(o.nome).includes(t));
          return os.length;
        };
        // com API: catálogo vem dela; contribuições do usuário (só no aparelho) somam localmente
        const n = contagemApi ? (contagemApi.get(m.id) ?? 0) + contar(e.contribuicoes) : contar(ofertas);
        const distM = distanciaEfetiva(m);
        const temFiltroOfertas = !!categoria || !!q.trim();
        const ok = (!ate1km || distM <= 1000) && (!aberto || m.abertoAgora) && (!temFiltroOfertas || n > 0);
        return { m, n, distM, ok };
      })
      .filter((x) => x.ok);

    return lista.sort((a, b) => a.distM - b.distM || b.n - a.n);
  }, [cat.mercados, ofertas, categoria, q, ate1km, aberto, contagemApi, e.contribuicoes, distanciaEfetiva]);

  const idPadrao = visiveis[0]?.m.id;
  const sel = visiveis.find((v) => v.m.id === (selId ?? idPadrao)) ?? visiveis[0];
  const idMaisPerto = temLocalizacao ? visiveis[0]?.m.id : undefined;

  const centroMapa = coords ?? CENTRO_SANTOS;
  const pontosMapa = useMemo(
    () =>
      visiveis.map(({ m, n }, idx) => ({
        m,
        ofertasCount: n,
        destaque: temLocalizacao && idx === 0,
        // o balão com o nome só aparece depois que o usuário escolhe uma loja (pino ou carrossel)
        selecionado: selSeq > 0 && sel?.m.id === m.id,
      })),
    [visiveis, temLocalizacao, sel?.m.id, selSeq],
  );

  useEffect(() => {
    if (!sel?.m.id) return;
    const chipEl = chipRefs.current.get(sel.m.id);
    const cont = carrosselRef.current;
    if (!chipEl || !cont) return;
    // rola só o carrossel (scrollIntoView poderia mexer na tela inteira)
    cont.scrollTo?.({ left: Math.max(0, chipEl.offsetLeft - (cont.clientWidth - chipEl.offsetWidth) / 2), behavior: 'smooth' });
  }, [sel?.m.id]);

  return (
    <Tela fixa>
      <Box sx={{ display: { xs: 'block', md: 'flex' }, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {/* Painel Esquerdo: Mapa com Pinos */}
        <Box sx={{ position: 'relative', width: { xs: '100%', md: 480, lg: 520 }, height: '100%', flex: 'none', overflow: 'hidden', borderRight: { md: `1.5px solid ${c.borda}` } }}>
          <Suspense
            fallback={
              <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: c.azulClaro }}>
                <Typography sx={{ fontWeight: 700, color: c.azulNoite }}>Carregando mapa…</Typography>
              </Box>
            }
          >
            <MapaInterativo
              centro={centroMapa}
              usuario={coords}
              pontos={pontosMapa}
              mercadoSelecionadoId={sel?.m.id}
              selecaoSeq={selSeq}
              paddingInferior={isCompacto ? alturaPainel : 28}
              controlesAcimaDoPainel={isCompacto}
              onSelecionar={selecionarPino}
            />
          </Suspense>

          {/* Barra de Busca e Filtros sobre o mapa */}
          <Box sx={{ position: 'absolute', left: 16, right: 16, top: 10, zIndex: 5 }}>
            <InputBase value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar mercado ou produto" type="search" fullWidth
              inputProps={{ 'aria-label': 'Buscar mercado ou produto' }}
              startAdornment={<InputAdornment position="start"><Icon name="search" size={22} color={c.navy} /></InputAdornment>}
              sx={{ background: 'linear-gradient(180deg, #eceae2, #fbfaf6 40%)', borderRadius: '14px', height: 50, px: '14px', fontSize: 16, fontWeight: 700, boxShadow: 'inset 0 2px 5px rgba(13,42,92,.22), 0 4px 14px rgba(13,42,92,.2)', '& input::placeholder': { color: '#7b8498', opacity: 1 } }} />
            <Box sx={{ display: 'flex', gap: '8px', mt: '10px', overflowX: 'auto', scrollbarWidth: 'none' }}>
              {[
                { l: 'Todos', on: !ate1km, f: () => setAte1km(false) },
                { l: 'Até 1 km', on: ate1km, f: () => setAte1km(true) },
                { l: 'Aberto agora', on: aberto, f: () => setAberto((v) => !v) },
              ].map((x) => <Chip key={x.l} label={x.l} onClick={x.f} aria-pressed={x.on} sx={chip(x.on)} />)}
              <Chip label={categoria ? NOMES_CAT[categoria] : 'Categorias'} onClick={(ev) => setMenu(ev.currentTarget)} aria-haspopup="menu" sx={chip(!!categoria)} />
              <Chip
                icon={<Icon name="gps" size={18} color={temLocalizacao ? '#fff' : c.azulNoite} />}
                label={statusGeo === 'buscando' ? 'Localizando…' : temLocalizacao ? 'Perto de você' : 'Usar GPS'}
                onClick={solicitar}
                sx={chip(temLocalizacao)}
              />
              <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
                <MenuItem onClick={() => { setCategoria(null); setMenu(null); }}>Todas as categorias</MenuItem>
                {(Object.keys(NOMES_CAT) as Categoria[]).map((k) => <MenuItem key={k} selected={categoria === k} onClick={() => { setCategoria(k); setMenu(null); }}>{NOMES_CAT[k]}</MenuItem>)}
              </Menu>
            </Box>
          </Box>

          {/* Painel inferior arrastável (apenas no Mobile): puxe para baixo para recolher e ver o mapa todo */}
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            <PainelArrastavel
              aberto={painelAberto}
              onAbertoChange={setPainelAberto}
              onAlturaVisivel={setAlturaPainel}
              topo={
                <>
                  <Typography data-testid="contagem-mercados" sx={{ px: '16px', pb: '4px', fontSize: 13, fontWeight: 700, color: c.cinza }}>
                    {visiveis.length === 1 ? '1 mercado no mapa' : `${visiveis.length} mercados no mapa`}{visiveis.length > 0 ? ' · por distância' : ''}
                  </Typography>
                  {visiveis.length === 0 && (
                    <Typography sx={{ textAlign: 'center', px: '16px', py: 1, fontWeight: 700 }}>Nenhum mercado com esses filtros. Tente tirar um filtro.</Typography>
                  )}
                  {/* Lista horizontal de lojas ordenadas por distância */}
                  {visiveis.length > 0 && (
                    <Box
                      ref={carrosselRef}
                      role="list"
                      aria-label="Lojas ordenadas por distância"
                      sx={{
                        display: 'flex',
                        gap: '6px',
                        overflowX: 'auto',
                        pb: '4px',
                        px: '16px',
                        position: 'relative',
                        touchAction: 'pan-x',
                        scrollbarWidth: 'none',
                        '&::-webkit-scrollbar': { display: 'none' },
                      }}
                    >
                      {visiveis.map(({ m, distM }, idx) => {
                        const ativo = sel?.m.id === m.id;
                        const destaque = temLocalizacao && idx === 0;
                        return (
                          <ButtonBase
                            key={m.id}
                            ref={(el: HTMLButtonElement | null) => {
                              if (el) chipRefs.current.set(m.id, el);
                              else chipRefs.current.delete(m.id);
                            }}
                            role="listitem"
                            aria-pressed={ativo}
                            onClick={() => selecionarLoja(m.id)}
                            sx={{
                              flex: 'none',
                              px: '10px',
                              py: '5px',
                              borderRadius: '12px',
                              border: `1.5px solid ${ativo ? c.azul : destaque ? c.verde : c.borda}`,
                              bgcolor: ativo ? c.azulClaro : destaque ? c.verdeClaro : '#FAFAFA',
                              color: c.grafite,
                              fontFamily: 'inherit',
                              fontSize: 13.5,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              gap: '5px',
                            }}
                          >
                            <LogoLoja m={m} size={20} fallback="nenhum" />
                            <span>{m.nomeCurto}</span>
                            <Box component="span" sx={{ color: destaque ? c.verde : c.cinza, fontWeight: 700 }}>
                              · {distancia(distM)}
                            </Box>
                          </ButtonBase>
                        );
                      })}
                    </Box>
                  )}
                </>
              }
            >
              {sel && (<>
                  <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <LojaArt m={sel.m} w={64} h={54} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <Typography variant="h4" component="h2" sx={{ fontSize: 19, lineHeight: 1.15 }}>{sel.m.nome}</Typography>
                        {sel.m.verificada && <SeloLojaVerificada compacto />}
                        {idMaisPerto === sel.m.id && (
                          <Chip label="Mais perto" size="small" sx={{ bgcolor: c.verdeClaro, color: c.verde, fontWeight: 800, height: 22, fontSize: 12 }} />
                        )}
                      </Box>
                      <Typography sx={{ fontSize: 15, mt: '2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}><Box component="b" sx={{ color: sel.m.abertoAgora ? c.verde : c.vermelho }}>{sel.m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {sel.m.abertoAgora ? sel.m.horario.replace('até', 'fecha às') : sel.m.horario}</Typography>
                      <Typography sx={{ fontSize: 15, color: c.cinza }}>{distancia(sel.distM)} · {sel.n === 0 ? 'Sem ofertas ativas no momento' : `${sel.n} ${sel.n === 1 ? 'oferta' : 'ofertas'} ${categoria || q ? 'nesse filtro' : 'ativas'}`}</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: '10px', mt: '10px' }}>
                    <Button size="compact" sx={{ flex: 1 }} onClick={() => guard('verDetalhe', () => nav(`/mercado/${sel.m.id}`), 'Entre para ver todas as ofertas deste mercado.')}>Ver ofertas</Button>
                    <Button size="compact" variant="outlined" sx={{ flex: 1 }} startIcon={<Icon name="route" size={24} />} onClick={() => abrirContato(sel.m, 'rota', avisar)}>Traçar rota</Button>
                  </Box>
              </>)}
            </PainelArrastavel>
          </Box>
        </Box>

        {/* Painel Direito (apenas no Desktop): Exploração completa de mercados */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, flexDirection: 'column', p: 3, overflowY: 'auto' }}>
          {sel ? (
            <Box sx={{ p: 3, borderRadius: '20px', border: `2px solid ${c.azul}`, bgcolor: c.azulClaro }}>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <LojaArt m={sel.m} w={100} h={84} />
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h3" component="h2" sx={{ fontSize: 28, color: c.azulNoite }}>{sel.m.nome}</Typography>
                    {sel.m.verificada && <SeloLojaVerificada compacto />}
                    {idMaisPerto === sel.m.id && (
                      <Chip label="Mais perto" size="small" sx={{ bgcolor: c.verde, color: '#fff', fontWeight: 800, fontSize: 13 }} />
                    )}
                  </Box>
                  <Typography sx={{ fontSize: 18, mt: '2px' }}>
                    <Box component="b" sx={{ color: sel.m.abertoAgora ? c.verde : c.vermelho }}>{sel.m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {sel.m.horario} · {distancia(sel.distM)}
                  </Typography>
                  <Typography sx={{ fontSize: 16, color: c.cinza, mt: '2px' }}>{sel.m.endereco}</Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
                <Button sx={{ flex: 1.2, minHeight: 52 }} onClick={() => guard('verDetalhe', () => nav(`/mercado/${sel.m.id}`), 'Entre para ver todas as ofertas deste mercado.')}>{sel.n === 0 ? 'Ver a página da loja' : `Ver todas as ${sel.n} ofertas`}</Button>
                <Button variant="outlined" sx={{ flex: 1, minHeight: 52 }} startIcon={<Icon name="route" size={24} />} onClick={() => abrirContato(sel.m, 'rota', avisar)}>Traçar rota</Button>
              </Box>
            </Box>
          ) : (
            <Typography sx={{ py: 3, fontWeight: 700 }}>Nenhum mercado encontrado com os filtros selecionados.</Typography>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mt: 3, mb: 1.5, gap: 1 }}>
            <Typography variant="sec" component="h3" sx={{ fontSize: 22 }}>
              {temLocalizacao ? `Lojas mais próximas (${visiveis.length})` : `Mercados no seu bairro (${visiveis.length})`}
            </Typography>
            <Typography sx={{ fontSize: 14, color: c.cinza }}>
              {temLocalizacao ? 'Ordenadas por distância' : 'Centro de Santos'}
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 1.5 }}>
            {visiveis.map(({ m, n, distM }, idx) => {
              const ativo = sel?.m.id === m.id;
              const maisPerto = temLocalizacao && idx === 0;
              return (
                <ButtonBase
                  key={m.id}
                  onClick={() => selecionarLoja(m.id)}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: `2px solid ${ativo ? c.azul : maisPerto ? c.verde : c.borda}`,
                    bgcolor: ativo ? '#fff' : maisPerto ? c.verdeClaro : '#FAFAFA',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    transition: 'all .15s ease',
                    boxShadow: ativo ? '0 4px 12px rgba(20, 80, 180, 0.12)' : 'none',
                    '&:hover': { bgcolor: '#fff', borderColor: c.azul },
                  }}
                >
                  <LojaArt m={m} w={56} h={44} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 18, color: c.azulNoite }}>{m.nomeCurto}</Typography>
                      {maisPerto && (
                        <Box component="span" sx={{ bgcolor: c.verde, color: '#fff', borderRadius: '99px', px: '7px', py: '1px', fontSize: 11, fontWeight: 800 }}>
                          Mais perto
                        </Box>
                      )}
                    </Box>
                    <Typography sx={{ fontSize: 15, color: c.cinza }}>{distancia(distM)} · {n} ofertas</Typography>
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
      </Box>
    </Tela>
  );
}

const chip = (_on: boolean) => ({ flex: 'none', minHeight: 44 });
