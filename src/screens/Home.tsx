import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CartaoOferta } from '../components/CartaoOferta';
import { InstalarPwaBanner } from '../components/InstalarPwaBanner';
import { Tela } from '../components/Layout';
import { Art, FotoOferta, Icon, Logo, Pill, Preco } from '../components/ui';
import { idsOfertasApi } from '../data/api';
import { useApp } from '../data/store';
import type { Categoria } from '../data/types';
import { useApiQuery } from '../data/useApiQuery';
import { brl, buscaOfertas, distancia } from '../data/util';
import { c } from '../theme';
import type { ArtName } from '../art/art';

const CATS: { id: Categoria; nome: string; arte: ArtName; bg: string }[] = [
  { id: 'hortifruti', nome: 'Hortifrúti', arte: 'hortifruti', bg: '#E7F5E2' },
  { id: 'acougue', nome: 'Açougue', arte: 'acougue', bg: '#FDE7E7' },
  { id: 'limpeza', nome: 'Limpeza', arte: 'limpeza', bg: '#E3F1FC' },
  { id: 'mercearia', nome: 'Mercearia', arte: 'mercearia', bg: '#FFF3D6' },
];

const TERMOS_RAPIDOS = ['Café', 'Arroz', 'Feijão', 'Leite', 'Tomate', 'Frango'];

export default function Home() {
  const { ofertas, cat, e, mercado } = useApp();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const categoria = params.get('cat') as Categoria | null;

  const setCat = (id: Categoria) => {
    const p = new URLSearchParams(params);
    if (categoria === id) p.delete('cat'); else p.set('cat', id);
    setParams(p, { replace: true });
  };

  const aplicarBuscaRapida = (termo: string) => {
    const novo = q.toLowerCase() === termo.toLowerCase() ? '' : termo;
    setQ(novo);
    const p = new URLSearchParams(params);
    if (novo) p.set('q', novo); else p.delete('q');
    setParams(p, { replace: true });
  };

  const limparFiltros = () => {
    setQ('');
    setParams(new URLSearchParams(), { replace: true });
  };

  // Busca/filtro feitos pela API; sem API (ou enquanto carrega/falha) vale o filtro local.
  const idsApi = useApiQuery(`${q.trim()}|${categoria ?? ''}`, (s) => idsOfertasApi({ q, categoria }, s));

  const filtradas = useMemo(() => {
    let l = buscaOfertas(ofertas, cat.mercados, q);
    if (categoria) l = l.filter((o) => o.categoria === categoria);
    if (idsApi) {
      // contribuições do usuário só existem no aparelho: continuam sendo filtradas localmente
      const minhas = new Set(e.contribuicoes.map((o) => o.id));
      const locais = new Set(l.filter((o) => minhas.has(o.id)).map((o) => o.id));
      l = ofertas.filter((o) => idsApi.has(o.id) || locais.has(o.id));
    }
    const dist = (id: string) => mercado(id)?.distanciaM ?? 9e9;
    return [...l].sort((a, b) => dist(a.mercadoId) - dist(b.mercadoId) || b.confirmacoes - a.confirmacoes);
  }, [ofertas, cat.mercados, q, categoria, mercado, idsApi, e.contribuicoes]);

  const destaques = ofertas.filter((o) => o.destaque);
  const buscando = !!q.trim() || !!categoria;
  const lista = buscando ? filtradas : filtradas.filter((o) => !o.destaque);

  return (
    <Tela>
      <Box sx={{ px: { xs: '18px', sm: '24px', md: '32px' }, py: { xs: 0, md: 3 }, pb: 5, maxWidth: 1240, width: '100%', mx: 'auto' }}>
        {/* Top bar no mobile */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', mt: '6px', mb: '12px' }}>
          <Logo size={24} />
          <Pill onClick={() => nav('/boas-vindas')} sx={{ bgcolor: c.azulClaro, color: c.azulNoite, fontSize: 16, px: '12px', py: '4px', minHeight: 40, whiteSpace: 'nowrap' }} aria-label={`Bairro: ${e.bairro || 'Vila Esperança'}. Trocar bairro`}>
            <Icon name="map" size={20} /> {e.bairro || 'Vila Esperança'}
          </Pill>
        </Box>

        {/* Hero Section — Proposta de Valor */}
        {!buscando ? (
          <Box
            sx={{
              bgcolor: c.azulClaro,
              borderRadius: { xs: '20px', md: '28px' },
              border: `1.5px solid ${c.borda}`,
              p: { xs: '18px 16px 20px', sm: '24px 22px', md: '36px 40px' },
              mt: { xs: 1, md: 0 },
              mb: { xs: 2.5, md: 3.5 },
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 4px 20px rgba(20, 80, 180, 0.05)',
            }}
          >
            <Box sx={{ display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: '1.2fr 0.8fr' }, gap: { md: 4 }, alignItems: 'center' }}>
              {/* Lado Esquerdo: Mensagem principal e proposta */}
              <Box>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '8px', bgcolor: '#fff', borderRadius: '99px', px: '12px', py: '4px', border: `1px solid ${c.borda}`, mb: '12px' }}>
                  <Icon name="map" size={18} color={c.azul} />
                  <Typography sx={{ fontWeight: 700, fontSize: 15, color: c.azulNoite }}>
                    {e.bairro ? `Economia no bairro: ${e.bairro}` : 'Vila Esperança'}
                  </Typography>
                </Box>

                <Typography
                  variant="h1"
                  component="h1"
                  sx={{
                    fontSize: { xs: 28, sm: 34, md: 42 },
                    lineHeight: 1.15,
                    color: c.azulNoite,
                    mb: '10px',
                  }}
                >
                  Economize nos mercados da sua vizinhança
                </Typography>

                <Typography sx={{ fontSize: { xs: 17, sm: 18, md: 20 }, color: c.cinza, lineHeight: 1.35, mb: '20px', maxWidth: 640 }}>
                  Preços reais dos mercados locais reunidos e <b>confirmados pelos vizinhos</b>. Compare antes de sair de casa e ajude a comunidade!
                </Typography>

                {/* 3 Pilares informativos */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: '10px', mb: { xs: 2.5, md: 0 } }}>
                  <Box sx={{ bgcolor: '#fff', p: '12px', borderRadius: '14px', border: `1px solid ${c.borda}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Box sx={{ color: c.azul, display: 'flex', bgcolor: c.azulClaro, p: '8px', borderRadius: '10px' }}><Icon name="home" size={22} /></Box>
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.azulNoite, lineHeight: 1.1 }}>Mercados Locais</Typography>
                      <Typography sx={{ fontSize: 13, color: c.cinza }}>Perto de você</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ bgcolor: '#fff', p: '12px', borderRadius: '14px', border: `1px solid ${c.borda}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Box sx={{ color: c.verde, display: 'flex', bgcolor: c.verdeClaro, p: '8px', borderRadius: '10px' }}><Icon name="check" size={22} /></Box>
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.azulNoite, lineHeight: 1.1 }}>Joinha Real</Typography>
                      <Typography sx={{ fontSize: 13, color: c.cinza }}>Preço garantido</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ bgcolor: '#fff', p: '12px', borderRadius: '14px', border: `1px solid ${c.borda}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Box sx={{ color: c.laranjaTexto, display: 'flex', bgcolor: c.laranjaClaro, p: '8px', borderRadius: '10px' }}><Icon name="plus" size={22} /></Box>
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.azulNoite, lineHeight: 1.1 }}>Colaborativo</Typography>
                      <Typography sx={{ fontSize: 13, color: c.cinza }}>Envie & ganhe pts</Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>

              {/* Lado Direito: Ilustração acolhedora (visível em tablet/desktop) */}
              <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                <Box sx={{ width: 280, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Art name="neighbors" w={240} h={130} />
                </Box>
                <Box
                  sx={{
                    bgcolor: '#fff',
                    borderRadius: '16px',
                    p: '12px 18px',
                    border: `1.5px solid ${c.azul}`,
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    mt: -2,
                    zIndex: 2,
                  }}
                >
                  <Art name="thumbs" w={28} />
                  <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 16, color: c.azulNoite }}>Comunidade ativa</Typography>
                    <Typography sx={{ fontSize: 14, color: c.cinza }}>Vizinhos confirmando preços hoje</Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        ) : null}

        {/* Barra de Busca Principal */}
        <Box sx={{ mb: '10px' }}>
          <InputBase
            value={q}
            onChange={(ev) => {
              const val = ev.target.value;
              setQ(val);
              const p = new URLSearchParams(params);
              if (val) p.set('q', val); else p.delete('q');
              setParams(p, { replace: true });
            }}
            placeholder="O que você quer comprar hoje? Ex.: café, arroz, sabão..."
            type="search"
            fullWidth
            inputProps={{ 'aria-label': 'O que você quer comprar hoje?', enterKeyHint: 'search' }}
            startAdornment={<InputAdornment position="start"><Icon name="search" size={28} color={c.azul} /></InputAdornment>}
            endAdornment={
              q ? (
                <InputAdornment position="end">
                  <ButtonBase onClick={() => { setQ(''); const p = new URLSearchParams(params); p.delete('q'); setParams(p, { replace: true }); }} sx={{ p: '6px', borderRadius: '50%', color: c.cinza }}>
                    <Icon name="x" size={22} />
                  </ButtonBase>
                </InputAdornment>
              ) : null
            }
            sx={{
              bgcolor: '#fff',
              border: `2.5px solid ${c.azul}`,
              borderRadius: '20px',
              height: { xs: 62, md: 68 },
              px: '16px',
              fontSize: { xs: 19, md: 21 },
              boxShadow: `0 4px 12px rgba(20, 80, 180, 0.08)`,
              '& .MuiInputAdornment-root': { mr: '10px' },
              '& input': { p: 0, textOverflow: 'ellipsis' },
              '& input::-webkit-search-cancel-button': { display: 'none' },
              '& input::placeholder': { color: c.cinza, opacity: 0.9 },
            }}
          />

          {/* Atalhos de busca rápida */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mt: '10px', overflowX: 'auto', pb: '4px', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            <Typography sx={{ fontSize: 15, fontWeight: 700, color: c.cinza, whiteSpace: 'nowrap', display: { xs: 'none', sm: 'inline' } }}>
              Populares:
            </Typography>
            {TERMOS_RAPIDOS.map((t) => {
              const ativo = q.toLowerCase() === t.toLowerCase();
              return (
                <Chip
                  key={t}
                  label={t}
                  clickable
                  onClick={() => aplicarBuscaRapida(t)}
                  sx={{
                    bgcolor: ativo ? c.azul : '#fff',
                    color: ativo ? '#fff' : c.grafite,
                    border: `1.5px solid ${ativo ? c.azul : c.borda}`,
                    fontWeight: 700,
                    fontSize: 15,
                    height: 36,
                    transition: 'all .15s ease',
                    '&:hover': { bgcolor: ativo ? c.azulNoite : c.azulClaro },
                  }}
                />
              );
            })}
          </Box>
        </Box>

        {!buscando && <InstalarPwaBanner />}

        {/* Categorias de Produtos */}
        <Box sx={{ mt: { xs: '14px', md: '20px' } }}>
          <Typography variant="sec" component="h2" sx={{ mb: '10px', fontSize: { xs: 20, md: 22 } }}>
            Explorar categorias
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: { xs: '10px', md: '14px' } }} role="group" aria-label="Categorias">
            {CATS.map((k) => {
              const on = categoria === k.id;
              return (
                <ButtonBase key={k.id} onClick={() => setCat(k.id)} aria-pressed={on}
                  sx={{ justifyContent: 'flex-start', gap: '10px', borderRadius: '18px', height: { xs: 60, md: 68 }, px: '14px', fontWeight: 700, fontSize: { xs: 18, md: 20 }, bgcolor: k.bg, fontFamily: 'inherit', color: c.grafite, outline: on ? `3px solid ${c.azulNoite}` : 'none', outlineOffset: -3, transition: 'all .15s ease', boxShadow: on ? '0 4px 12px rgba(11, 47, 110, 0.15)' : 'none', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 6px 16px rgba(0,0,0,0.06)' } }}>
                  <Art name={k.arte} w={46} /> {k.nome}{on && <Box component="span" sx={{ ml: 'auto', color: c.azulNoite }}><Icon name="check" size={24} /></Box>}
                </ButtonBase>
              );
            })}
          </Box>
        </Box>

        {/* Destaques do dia */}
        {!buscando && (<>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mt: { xs: '20px', md: '32px' }, mb: '12px' }}>
            <Box>
              <Typography variant="sec" component="h2" sx={{ fontSize: { xs: 22, md: 26 }, lineHeight: 1.1 }}>Destaques do dia</Typography>
              <Typography sx={{ fontSize: 16, color: c.cinza, mt: '2px' }}>Maiores economias confirmadas hoje pelos vizinhos</Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: { xs: '12px', md: '16px' }, overflowX: 'auto', mr: { xs: '-18px', md: 0 }, pr: { xs: '18px', md: 0 }, scrollSnapType: 'x mandatory', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, pb: { md: 0.5 } }}>
            {destaques.map((o, i) => {
              const m = mercado(o.mercadoId);
              const escuro = i % 2 === 0;
              return (
                <ButtonBase key={o.id} onClick={() => nav(`/oferta/${o.id}`)} sx={{ flex: 'none', width: { xs: 322, sm: 340, md: 360 }, borderRadius: '20px', bgcolor: escuro ? c.azulNoite : c.laranja, color: escuro ? '#fff' : c.grafite, p: '14px', display: 'flex', gap: '12px', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', scrollSnapAlign: 'start', fontFamily: 'inherit', transition: 'transform .15s ease, box-shadow .15s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 6px 16px rgba(0,0,0,0.1)' } }}>
                  <FotoOferta o={o} w={128} h={104} artW={80} bg="#fff" />
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: 19, lineHeight: 1.25 }}>{o.nome}</Typography>
                    <Preco v={brl(o.preco)} size={31} color={escuro ? '#fff' : c.azulNoite} sx={{ my: '4px' }} />
                    <Typography sx={{ fontSize: 17 }}>{m?.nomeCurto} · {distancia(m?.distanciaM ?? 0)}</Typography>
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
        </>)}

        {/* Seção Principal de Ofertas */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mt: { xs: '22px', md: '36px' }, mb: '14px' }}>
          <Box>
            <Typography variant="sec" component="h2" sx={{ fontSize: { xs: 22, md: 26 }, lineHeight: 1.1 }}>
              {buscando ? `${filtradas.length} ${filtradas.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}` : 'Ofertas perto de você'}
            </Typography>
            <Typography sx={{ fontSize: 16, color: c.cinza, mt: '2px' }}>
              {buscando ? `Filtrando por ${q ? `"${q}"` : ''}${q && categoria ? ' em ' : ''}${categoria ? CATS.find((c) => c.id === categoria)?.nome : ''}` : `Exibindo produtos próximos em ${e.bairro || 'Vila Esperança'}`}
            </Typography>
          </Box>
          {buscando && (
            <Button variant="outlined" size="compact" onClick={limparFiltros} sx={{ borderRadius: '99px', fontSize: 15 }}>
              Limpar filtros
            </Button>
          )}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: { xs: '12px', md: '16px' } }}>
          {lista.map((o) => <CartaoOferta key={o.id} o={o} />)}
        </Box>

        {!lista.length && (
          <Box sx={{ textAlign: 'center', py: 4, bgcolor: c.azulClaro, borderRadius: '22px', mt: 3, border: `1.5px solid ${c.borda}` }}>
            <Art name="cameraTag" w={140} h={105} />
            <Typography sx={{ fontWeight: 800, fontSize: 22, color: c.azulNoite, mt: 2 }}>Nenhuma oferta encontrada</Typography>
            <Typography sx={{ color: c.cinza, fontSize: 17, px: 3, mt: 0.5, maxWidth: 500, mx: 'auto' }}>
              Não encontramos essa oferta no momento. Viu esse produto barato em algum mercado? Envie uma foto da etiqueta e ajude seus vizinhos!
            </Typography>
            <Button variant="contained" color="secondary" onClick={() => nav('/contribuir')} sx={{ mt: 2.5, minHeight: 48, borderRadius: '99px' }} startIcon={<Icon name="plus" size={22} />}>
              Contribuir com oferta (+15 pts)
            </Button>
          </Box>
        )}
      </Box>
    </Tela>
  );
}
