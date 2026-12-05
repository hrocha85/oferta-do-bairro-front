import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Menu, MenuItem, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { Art, Icon } from '../components/ui';
import { contagemMercadosApi } from '../data/api';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { Categoria, Coords, Mercado, Oferta } from '../data/types';
import { useApiQuery } from '../data/useApiQuery';
import { distancia, norm } from '../data/util';
import { abrirContato } from '../components/contato';
import { c } from '../theme';

const NOMES_CAT: Record<Categoria, string> = { hortifruti: 'Hortifrúti', acougue: 'Açougue', limpeza: 'Limpeza', mercearia: 'Mercearia' };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function deslocamentoMetros(origem: Coords, destino: Coords) {
  const dxM = (destino.lng - origem.lng) * 111320 * Math.cos((origem.lat * Math.PI) / 180);
  const dyM = -(destino.lat - origem.lat) * 111320;
  return { dxM, dyM };
}

function MarcadorUsuario() {
  return (
    <Box
      role="status"
      aria-label="Você está aqui"
      sx={{
        position: 'absolute',
        left: '50%',
        top: '48%',
        transform: 'translate(-50%, -50%)',
        zIndex: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: 24,
          height: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: -8,
            borderRadius: '50%',
            bgcolor: 'rgba(20, 80, 180, 0.22)',
            border: '2px solid rgba(20, 80, 180, 0.35)',
          }}
        />
        <Box
          sx={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            bgcolor: c.azul,
            border: '3px solid #fff',
            boxShadow: '0 2px 8px rgba(11, 47, 110, 0.45)',
          }}
        />
      </Box>
      <Box
        sx={{
          mt: '4px',
          bgcolor: c.azulNoite,
          color: '#fff',
          borderRadius: '99px',
          px: '9px',
          py: '2px',
          fontSize: 13,
          fontWeight: 700,
          whiteSpace: 'nowrap',
          boxShadow: '0 2px 6px #0003',
        }}
      >
        Você está aqui
      </Box>
    </Box>
  );
}

function Pino({
  m,
  n,
  distM,
  sel,
  maisPerto,
  temGeo,
  pos,
  onClick,
}: {
  m: Mercado;
  n: number;
  distM: number;
  sel: boolean;
  maisPerto: boolean;
  temGeo: boolean;
  pos: { left: number | string; top: number | string };
  onClick: () => void;
}) {
  const cor = sel ? c.laranja : maisPerto ? c.verde : m.pino.cor === 'verde' ? c.verde : c.azul;
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={sel}
      aria-label={`${m.nomeCurto}: ${n} ofertas, ${distancia(distM)}${maisPerto ? ', mais perto' : ''}`}
      sx={{
        position: 'absolute',
        left: pos.left,
        top: pos.top,
        transform: `translate(-50%,-100%) scale(${sel ? 1.14 : maisPerto ? 1.05 : 1})`,
        transformOrigin: 'bottom center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: sel ? 4 : maisPerto ? 3 : 1,
        fontFamily: 'inherit',
        transition: 'transform .15s, left .25s ease, top .25s ease',
      }}
    >
      {maisPerto && (
        <Box
          sx={{
            bgcolor: c.verde,
            color: '#fff',
            borderRadius: '99px',
            px: '7px',
            py: '1px',
            fontSize: 11,
            fontWeight: 800,
            mb: '2px',
            boxShadow: '0 1px 4px #0003',
            whiteSpace: 'nowrap',
          }}
        >
          Mais perto
        </Box>
      )}
      <Box
        sx={{
          bgcolor: cor,
          color: sel ? c.grafite : '#fff',
          border: maisPerto && !sel ? `3px solid ${c.verdeClaro}` : '3px solid #fff',
          borderRadius: '16px',
          px: '10px',
          py: '3px',
          fontWeight: 700,
          fontSize: 16,
          boxShadow: maisPerto ? '0 3px 10px rgba(19, 112, 58, 0.35)' : '0 2px 6px #0003',
          whiteSpace: 'nowrap',
        }}
      >
        {n} ofertas
      </Box>
      <Box sx={{ width: 0, height: 0, borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: `12px solid ${cor}`, mt: '-2px' }} />
      <Box sx={{ bgcolor: '#fffd', borderRadius: '6px', px: '6px', fontSize: 14, fontWeight: 700, color: c.grafite, mt: '2px', whiteSpace: 'nowrap', boxShadow: '0 1px 3px #0002' }}>
        {m.nomeCurto}{temGeo ? ` · ${distancia(distM)}` : ''}
      </Box>
    </ButtonBase>
  );
}

export default function Mapa() {
  const { cat, ofertas, e, avisar } = useApp();
  const { coords, temLocalizacao, status: statusGeo, solicitar, distanciaEfetiva } = useGeolocalizacao();
  const { requireAuth } = useAuth();
  const nav = useNavigate();
  const [selId, setSelId] = useState<string | null>(null);
  const [ate1kmUsuario, setAte1kmUsuario] = useState<boolean | null>(null);
  const [aberto, setAberto] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState('');

  // Sem permissão: mantém "Até 1 km" ativo (comportamento atual em Santos).
  // Com permissão: ativa por padrão só se houver loja dentro de 1 km, evitando tela vazia se o usuário estiver longe.
  const existeDentro1km = useMemo(
    () => cat.mercados.some((m) => distanciaEfetiva(m) <= 1000),
    [cat.mercados, distanciaEfetiva],
  );
  const ate1km = ate1kmUsuario !== null ? ate1kmUsuario : (!temLocalizacao || existeDentro1km);

  // Contagem de ofertas por mercado calculada pela API; sem API (ou enquanto carrega/falha) vale o cálculo local.
  const contagemApi = useApiQuery(
    `${q.trim()}|${categoria ?? ''}|${ate1km}|${aberto}`,
    (s) => contagemMercadosApi({ q, categoria, ateM: !temLocalizacao && ate1km ? 1000 : undefined, abertoAgora: aberto }, s),
  );

  const visiveis = useMemo(() => {
    const lista = cat.mercados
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
        const ok = (!ate1km || distM <= 1000) && (!aberto || m.abertoAgora) && n > 0;
        return { m, n, distM, ok };
      })
      .filter((x) => x.ok);

    return lista.sort((a, b) => a.distM - b.distM || b.n - a.n);
  }, [cat.mercados, ofertas, categoria, q, ate1km, aberto, contagemApi, e.contribuicoes, distanciaEfetiva]);

  // Posição dos pinos: com localização, centrada no usuário; sem permissão, posições padrão (centro de Santos).
  const posicoesPinos = useMemo(() => {
    const mapa = new Map<string, { left: number | string; top: number | string }>();
    if (!coords) {
      for (const { m } of visiveis) {
        mapa.set(m.id, { left: m.pino.x, top: m.pino.y });
      }
      return mapa;
    }

    const deltas = visiveis.map(({ m }) => {
      if (typeof m.lat === 'number' && typeof m.lng === 'number') {
        return { id: m.id, ...deslocamentoMetros(coords, { lat: m.lat, lng: m.lng }) };
      }
      return { id: m.id, dxM: 0, dyM: 0 };
    });

    const maxDelta = deltas.reduce((acc, d) => Math.max(acc, Math.abs(d.dxM), Math.abs(d.dyM)), 0);
    const escalaM = Math.max(1100, maxDelta * 1.25);

    for (const d of deltas) {
      const leftPct = clamp(50 + (d.dxM / escalaM) * 38, 13, 87);
      const topPct = clamp(48 + (d.dyM / escalaM) * 24, 24, 70);
      mapa.set(d.id, { left: `${leftPct.toFixed(1)}%`, top: `${topPct.toFixed(1)}%` });
    }
    return mapa;
  }, [coords, visiveis]);

  const idPadrao = temLocalizacao ? visiveis[0]?.m.id : 'boa-vizinhanca';
  const sel = visiveis.find((v) => v.m.id === (selId ?? idPadrao)) ?? visiveis[0];
  const idMaisPerto = temLocalizacao ? visiveis[0]?.m.id : undefined;

  return (
    <Tela fixa>
      <Box sx={{ display: { xs: 'block', md: 'flex' }, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {/* Painel Esquerdo: Mapa com Pinos */}
        <Box sx={{ position: 'relative', width: { xs: '100%', md: 480, lg: 520 }, height: '100%', flex: 'none', overflow: 'hidden', borderRight: { md: `1.5px solid ${c.borda}` } }}>
          {/* Fundo do Mapa */}
          <Box sx={{ position: 'absolute', inset: 0, '& svg': { width: '100%', height: '100%' } }}>
            <Art name="mapBg" w={390} h={844} sx={{ width: '100%', height: '100%' }} />
          </Box>

          {/* Pinos de Mercados e marcador do usuário */}
          <Box sx={{ position: 'absolute', inset: 0, top: temLocalizacao ? 0 : -40 }}>
            {temLocalizacao && <MarcadorUsuario />}
            {visiveis.map(({ m, n, distM }) => (
              <Pino
                key={m.id}
                m={m}
                n={n}
                distM={distM}
                sel={sel?.m.id === m.id}
                maisPerto={idMaisPerto === m.id}
                temGeo={temLocalizacao}
                pos={posicoesPinos.get(m.id) ?? { left: m.pino.x, top: m.pino.y }}
                onClick={() => setSelId(m.id)}
              />
            ))}
          </Box>

          {/* Barra de Busca e Filtros sobre o mapa */}
          <Box sx={{ position: 'absolute', left: 16, right: 16, top: 10, zIndex: 5 }}>
            <InputBase value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar mercado ou produto" type="search" fullWidth
              inputProps={{ 'aria-label': 'Buscar mercado ou produto' }}
              startAdornment={<InputAdornment position="start"><Icon name="search" size={26} color={c.azul} /></InputAdornment>}
              sx={{ bgcolor: '#fff', borderRadius: '18px', height: 60, px: '14px', fontSize: 20, boxShadow: '0 4px 14px #0003', border: `2px solid ${c.borda}`, '& input::placeholder': { color: c.cinza, opacity: 1 } }} />
            <Box sx={{ display: 'flex', gap: '8px', mt: '10px', overflowX: 'auto', scrollbarWidth: 'none' }}>
              {[
                { l: 'Até 1 km', on: ate1km, f: () => setAte1kmUsuario(!ate1km) },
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

          {/* Card Flutuante Inferior (apenas no Mobile) */}
          <Box sx={{ display: { xs: 'block', md: 'none' }, position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, bgcolor: '#fff', borderRadius: '26px 26px 0 0', boxShadow: '0 -6px 20px #0003', p: '10px 16px 14px' }}>
            <Box sx={{ width: 56, height: 6, borderRadius: 3, bgcolor: '#C9D0DA', mx: 'auto', mb: '8px' }} />

            {/* Lista horizontal de lojas ordenadas por distância */}
            {visiveis.length > 0 && (
              <Box
                role="list"
                aria-label="Lojas ordenadas por distância"
                sx={{
                  display: 'flex',
                  gap: '6px',
                  overflowX: 'auto',
                  pb: '8px',
                  mb: '8px',
                  borderBottom: `1px solid ${c.borda}`,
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
                      role="listitem"
                      onClick={() => setSelId(m.id)}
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
                      <span>{m.nomeCurto}</span>
                      <Box component="span" sx={{ color: destaque ? c.verde : c.cinza, fontWeight: 700 }}>
                        · {distancia(distM)}
                      </Box>
                    </ButtonBase>
                  );
                })}
              </Box>
            )}

            {sel ? (<>
              <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Art name={sel.m.arte} w={84} h={70} />
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <Typography variant="h4" component="h2" sx={{ fontSize: 22 }}>{sel.m.nome}</Typography>
                    {idMaisPerto === sel.m.id && (
                      <Chip label="Mais perto" size="small" sx={{ bgcolor: c.verdeClaro, color: c.verde, fontWeight: 800, height: 22, fontSize: 12 }} />
                    )}
                  </Box>
                  <Typography sx={{ fontSize: 17, mt: '2px' }}><Box component="b" sx={{ color: sel.m.abertoAgora ? c.verde : c.vermelho }}>{sel.m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {sel.m.abertoAgora ? sel.m.horario.replace('até', 'fecha às') : sel.m.horario}</Typography>
                  <Typography sx={{ fontSize: 17, color: c.cinza }}>{distancia(sel.distM)} · {sel.n} ofertas {categoria || q ? 'nesse filtro' : 'ativas'}</Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: '10px', mt: '10px' }}>
                <Button size="compact" sx={{ flex: 1 }} onClick={() => requireAuth(() => nav(`/mercado/${sel.m.id}`), 'Entre para ver todas as ofertas deste mercado.')}>Ver ofertas</Button>
                <Button size="compact" variant="outlined" sx={{ flex: 1 }} startIcon={<Icon name="route" size={24} />} onClick={() => abrirContato(sel.m, 'rota', avisar)}>Traçar rota</Button>
              </Box>
            </>) : (
              <Typography sx={{ textAlign: 'center', py: 2, fontWeight: 700 }}>Nenhum mercado com esses filtros. Tente tirar um filtro.</Typography>
            )}
          </Box>
        </Box>

        {/* Painel Direito (apenas no Desktop): Exploração completa de mercados */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, flexDirection: 'column', p: 3, overflowY: 'auto' }}>
          {sel ? (
            <Box sx={{ p: 3, borderRadius: '20px', border: `2px solid ${c.azul}`, bgcolor: c.azulClaro }}>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Art name={sel.m.arte} w={100} h={84} />
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h3" component="h2" sx={{ fontSize: 28, color: c.azulNoite }}>{sel.m.nome}</Typography>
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
                <Button sx={{ flex: 1.2, minHeight: 52 }} onClick={() => requireAuth(() => nav(`/mercado/${sel.m.id}`), 'Entre para ver todas as ofertas deste mercado.')}>Ver todas as {sel.n} ofertas</Button>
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
                  onClick={() => setSelId(m.id)}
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
                  <Art name={m.arteSemPlaca} w={56} h={44} />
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

const chip = (on: boolean) => ({ bgcolor: on ? c.azulNoite : '#fff', color: on ? '#fff' : c.grafite, border: `2px solid ${on ? c.azulNoite : c.borda}`, boxShadow: '0 2px 6px #0002', flex: 'none', minHeight: 44, '&:hover': { bgcolor: on ? c.azulNoite : '#f4f6f9' } });
