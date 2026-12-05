import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Menu, MenuItem, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { Art, Icon } from '../components/ui';
import { contagemMercadosApi } from '../data/api';
import { useApp } from '../data/store';
import type { Categoria, Mercado, Oferta } from '../data/types';
import { useApiQuery } from '../data/useApiQuery';
import { distancia, norm } from '../data/util';
import { abrirContato } from '../components/contato';
import { c } from '../theme';

const NOMES_CAT: Record<Categoria, string> = { hortifruti: 'Hortifrúti', acougue: 'Açougue', limpeza: 'Limpeza', mercearia: 'Mercearia' };

function Pino({ m, n, sel, onClick }: { m: Mercado; n: number; sel: boolean; onClick: () => void }) {
  const cor = sel ? c.laranja : m.pino.cor === 'verde' ? c.verde : c.azul;
  return (
    <ButtonBase onClick={onClick} aria-pressed={sel} aria-label={`${m.nomeCurto}: ${n} ofertas`}
      sx={{ position: 'absolute', left: m.pino.x, top: m.pino.y, transform: `translate(-50%,-100%) scale(${sel ? 1.18 : 1})`, transformOrigin: 'bottom center', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: sel ? 2 : 1, fontFamily: 'inherit', transition: 'transform .15s' }}>
      <Box sx={{ bgcolor: cor, color: sel ? c.grafite : '#fff', border: '3px solid #fff', borderRadius: '16px', px: '10px', py: '3px', fontWeight: 700, fontSize: 17, boxShadow: '0 2px 6px #0003', whiteSpace: 'nowrap' }}>{n} ofertas</Box>
      <Box sx={{ width: 0, height: 0, borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: `12px solid ${cor}`, mt: '-2px' }} />
      <Box sx={{ bgcolor: '#fffd', borderRadius: '6px', px: '6px', fontSize: 15, fontWeight: 700, color: c.grafite, mt: '2px', whiteSpace: 'nowrap' }}>{m.nomeCurto}</Box>
    </ButtonBase>
  );
}

export default function Mapa() {
  const { cat, ofertas, e, avisar } = useApp();
  const { requireAuth } = useAuth();
  const nav = useNavigate();
  const [selId, setSel] = useState('boa-vizinhanca');
  const [ate1km, setAte1km] = useState(true);
  const [aberto, setAberto] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState('');

  // Contagem de ofertas por mercado calculada pela API; sem API (ou enquanto carrega/falha) vale o cálculo local.
  const contagemApi = useApiQuery(
    `${q.trim()}|${categoria ?? ''}|${ate1km}|${aberto}`,
    (s) => contagemMercadosApi({ q, categoria, ateM: ate1km ? 1000 : undefined, abertoAgora: aberto }, s),
  );

  const visiveis = useMemo(() => cat.mercados.map((m) => {
    const contar = (lista: Oferta[]) => {
      let os = lista.filter((o) => o.mercadoId === m.id);
      if (categoria) os = os.filter((o) => o.categoria === categoria);
      const t = norm(q.trim());
      const casaNome = !t || norm(m.nome).includes(t);
      if (t && !casaNome) os = os.filter((o) => norm(o.nome).includes(t));
      return os.length;
    };
    // com API: catálogo vem dela; contribuições do usuário (só no aparelho) somam localmente
    const n = contagemApi ? (contagemApi.get(m.id) ?? 0) + contar(e.contribuicoes) : contar(ofertas);
    const ok = (!ate1km || m.distanciaM <= 1000) && (!aberto || m.abertoAgora) && n > 0;
    return { m, n, ok };
  }).filter((x) => x.ok), [cat.mercados, ofertas, categoria, q, ate1km, aberto, contagemApi, e.contribuicoes]);

  const sel = visiveis.find((v) => v.m.id === selId) ?? visiveis[0];

  return (
    <Tela fixa>
      <Box sx={{ display: { xs: 'block', md: 'flex' }, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {/* Painel Esquerdo: Mapa com Pinos */}
        <Box sx={{ position: 'relative', width: { xs: '100%', md: 480, lg: 520 }, height: '100%', flex: 'none', overflow: 'hidden', borderRight: { md: `1.5px solid ${c.borda}` } }}>
          {/* Fundo do Mapa */}
          <Box sx={{ position: 'absolute', inset: 0, '& svg': { width: '100%', height: '100%' } }}>
            <Art name="mapBg" w={390} h={844} sx={{ width: '100%', height: '100%' }} />
          </Box>

          {/* Pinos de Mercados */}
          <Box sx={{ position: 'absolute', inset: 0, top: -40 }}>
            {visiveis.map(({ m, n }) => <Pino key={m.id} m={m} n={n} sel={sel?.m.id === m.id} onClick={() => setSel(m.id)} />)}
          </Box>

          {/* Barra de Busca e Filtros sobre o mapa */}
          <Box sx={{ position: 'absolute', left: 16, right: 16, top: 10, zIndex: 3 }}>
            <InputBase value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar mercado ou produto" type="search" fullWidth
              inputProps={{ 'aria-label': 'Buscar mercado ou produto' }}
              startAdornment={<InputAdornment position="start"><Icon name="search" size={26} color={c.azul} /></InputAdornment>}
              sx={{ bgcolor: '#fff', borderRadius: '18px', height: 60, px: '14px', fontSize: 20, boxShadow: '0 4px 14px #0003', border: `2px solid ${c.borda}`, '& input::placeholder': { color: c.cinza, opacity: 1 } }} />
            <Box sx={{ display: 'flex', gap: '8px', mt: '10px', overflowX: 'auto', scrollbarWidth: 'none' }}>
              {[
                { l: 'Até 1 km', on: ate1km, f: () => setAte1km((v) => !v) },
                { l: 'Aberto agora', on: aberto, f: () => setAberto((v) => !v) },
              ].map((x) => <Chip key={x.l} label={x.l} onClick={x.f} aria-pressed={x.on} sx={chip(x.on)} />)}
              <Chip label={categoria ? NOMES_CAT[categoria] : 'Categorias'} onClick={(ev) => setMenu(ev.currentTarget)} aria-haspopup="menu" sx={chip(!!categoria)} />
              <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
                <MenuItem onClick={() => { setCategoria(null); setMenu(null); }}>Todas as categorias</MenuItem>
                {(Object.keys(NOMES_CAT) as Categoria[]).map((k) => <MenuItem key={k} selected={categoria === k} onClick={() => { setCategoria(k); setMenu(null); }}>{NOMES_CAT[k]}</MenuItem>)}
              </Menu>
            </Box>
          </Box>

          {/* Card Flutuante Inferior (apenas no Mobile) */}
          <Box sx={{ display: { xs: 'block', md: 'none' }, position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 3, bgcolor: '#fff', borderRadius: '26px 26px 0 0', boxShadow: '0 -6px 20px #0003', p: '10px 18px 16px' }}>
            <Box sx={{ width: 56, height: 6, borderRadius: 3, bgcolor: '#C9D0DA', mx: 'auto', mb: '10px' }} />
            {sel ? (<>
              <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Art name={sel.m.arte} w={84} h={70} />
                <Box>
                  <Typography variant="h4" component="h2" sx={{ fontSize: 24 }}>{sel.m.nome}</Typography>
                  <Typography sx={{ fontSize: 18, mt: '2px' }}><Box component="b" sx={{ color: sel.m.abertoAgora ? c.verde : c.vermelho }}>{sel.m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {sel.m.abertoAgora ? sel.m.horario.replace('até', 'fecha às') : sel.m.horario}</Typography>
                  <Typography sx={{ fontSize: 18, color: c.cinza }}>{distancia(sel.m.distanciaM)} · {sel.n} ofertas {categoria || q ? 'nesse filtro' : 'ativas'}</Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: '10px', mt: '12px' }}>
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
                  <Typography variant="h3" component="h2" sx={{ fontSize: 28, color: c.azulNoite }}>{sel.m.nome}</Typography>
                  <Typography sx={{ fontSize: 18, mt: '2px' }}>
                    <Box component="b" sx={{ color: sel.m.abertoAgora ? c.verde : c.vermelho }}>{sel.m.abertoAgora ? 'Aberto agora' : 'Fechado'}</Box> · {sel.m.horario} · {distancia(sel.m.distanciaM)}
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

          <Typography variant="sec" component="h3" sx={{ fontSize: 22, mt: 3, mb: 1.5 }}>
            Mercados no seu bairro ({visiveis.length})
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 1.5 }}>
            {visiveis.map(({ m, n }) => {
              const ativo = sel?.m.id === m.id;
              return (
                <ButtonBase
                  key={m.id}
                  onClick={() => setSel(m.id)}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: `2px solid ${ativo ? c.azul : c.borda}`,
                    bgcolor: ativo ? '#fff' : '#FAFAFA',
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
                    <Typography sx={{ fontWeight: 700, fontSize: 18, color: c.azulNoite }}>{m.nomeCurto}</Typography>
                    <Typography sx={{ fontSize: 15, color: c.cinza }}>{distancia(m.distanciaM)} · {n} ofertas</Typography>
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
