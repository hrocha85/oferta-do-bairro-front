import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CartaoOferta } from '../components/CartaoOferta';
import { InstalarPwaBanner } from '../components/InstalarPwaBanner';
import { Tela } from '../components/Layout';
import { Art, Icon, Logo, Pill } from '../components/ui';
import { idsOfertasApi } from '../data/api';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { Categoria } from '../data/types';
import { useApiQuery } from '../data/useApiQuery';
import { buscaOfertas } from '../data/util';
import { c } from '../theme';
import type { ArtName } from '../art/art';

const CATS: { id: Categoria; nome: string; arte: ArtName; bg: string }[] = [
  { id: 'hortifruti', nome: 'Hortifrúti', arte: 'hortifruti', bg: '#E7F5E2' },
  { id: 'acougue', nome: 'Açougue', arte: 'acougue', bg: '#FDE7E7' },
  { id: 'limpeza', nome: 'Limpeza', arte: 'limpeza', bg: '#E3F1FC' },
  { id: 'mercearia', nome: 'Mercearia', arte: 'mercearia', bg: '#FFF3D6' },
];

export default function Home() {
  const { ofertas, cat, e, mercado } = useApp();
  const { temLocalizacao, distanciaEfetiva } = useGeolocalizacao();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const categoria = params.get('cat') as Categoria | null;
  const temBairro = !!e.bairro.trim();
  const podeOrdenarDistancia = temLocalizacao || temBairro;
  const [ordemUsuario, setOrdemUsuario] = useState<'preco' | 'recentes' | 'distancia' | null>(null);
  const ordemPadrao: 'distancia' | 'preco' = podeOrdenarDistancia ? 'distancia' : 'preco';
  const ordemEfetiva = ordemUsuario === null
    ? ordemPadrao
    : (!podeOrdenarDistancia && ordemUsuario === 'distancia' ? 'preco' : ordemUsuario);

  const setCat = (id: Categoria) => {
    const p = new URLSearchParams(params);
    if (categoria === id) p.delete('cat'); else p.set('cat', id);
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
    const dist = (id: string) => distanciaEfetiva(mercado(id));
    if (ordemEfetiva === 'recentes') {
      return [...l];
    }
    if (ordemEfetiva === 'distancia') {
      return [...l].sort((a, b) => dist(a.mercadoId) - dist(b.mercadoId) || a.preco - b.preco || b.confirmacoes - a.confirmacoes);
    }
    return [...l].sort((a, b) => a.preco - b.preco || b.confirmacoes - a.confirmacoes);
  }, [ofertas, cat.mercados, q, categoria, mercado, idsApi, e.contribuicoes, ordemEfetiva, distanciaEfetiva]);

  const buscando = !!q.trim() || !!categoria;
  const lista = filtradas;

  return (
    <Tela>
      <Box sx={{ px: { xs: '14px', sm: '24px', md: '32px' }, py: { xs: 0, md: 2.5 }, pb: 5, maxWidth: 1240, width: '100%', mx: 'auto' }}>
        {/* Cabeçalho no mobile */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', mt: '6px', mb: '8px', gap: '8px' }}>
          <Logo size={22} />
          <Pill
            onClick={() => nav('/boas-vindas')}
            sx={{ bgcolor: c.azulClaro, color: c.azulNoite, fontSize: 14, px: '10px', py: '4px', minHeight: 36, whiteSpace: 'nowrap' }}
            aria-label={temBairro ? `Bairro: ${e.bairro}. Trocar bairro` : 'Informar meu bairro para melhorar a distância'}
          >
            <Icon name="map" size={18} /> {temBairro ? e.bairro : 'Informar meu bairro'}
          </Pill>
        </Box>

        {/* Barra de Busca + Filtros compactos */}
        <Box sx={{ mb: '8px' }}>
          <InputBase
            value={q}
            onChange={(ev) => {
              const val = ev.target.value;
              setQ(val);
              const p = new URLSearchParams(params);
              if (val) p.set('q', val); else p.delete('q');
              setParams(p, { replace: true });
            }}
            placeholder="Buscar produto ou mercado (ex.: café, arroz...)"
            type="search"
            fullWidth
            inputProps={{ 'aria-label': 'O que você quer comprar hoje?', enterKeyHint: 'search' }}
            startAdornment={<InputAdornment position="start"><Icon name="search" size={24} color={c.azul} /></InputAdornment>}
            endAdornment={
              q ? (
                <InputAdornment position="end">
                  <ButtonBase onClick={() => { setQ(''); const p = new URLSearchParams(params); p.delete('q'); setParams(p, { replace: true }); }} sx={{ p: '4px', borderRadius: '50%', color: c.cinza }} aria-label="Limpar busca">
                    <Icon name="x" size={20} />
                  </ButtonBase>
                </InputAdornment>
              ) : null
            }
            sx={{
              bgcolor: '#fff',
              border: `2px solid ${c.azul}`,
              borderRadius: '16px',
              height: { xs: 48, md: 56 },
              px: '12px',
              fontSize: { xs: 17, md: 19 },
              boxShadow: '0 2px 8px rgba(20, 80, 180, 0.06)',
              '& .MuiInputAdornment-root': { mr: '8px' },
              '& input': { p: 0, textOverflow: 'ellipsis' },
              '& input::-webkit-search-cancel-button': { display: 'none' },
              '& input::placeholder': { color: c.cinza, opacity: 0.9 },
            }}
          />

          {/* Filtros de categoria e ordenação em linha compacta */}
          <Box
            role="group"
            aria-label="Filtros e ordenação"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              mt: '8px',
              overflowX: 'auto',
              pb: '2px',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {podeOrdenarDistancia && (
              <Chip
                label="Mais perto"
                clickable
                onClick={() => setOrdemUsuario('distancia')}
                aria-pressed={ordemEfetiva === 'distancia'}
                sx={{
                  flex: 'none',
                  bgcolor: ordemEfetiva === 'distancia' ? c.azulNoite : '#fff',
                  color: ordemEfetiva === 'distancia' ? '#fff' : c.grafite,
                  border: `1.5px solid ${ordemEfetiva === 'distancia' ? c.azulNoite : c.borda}`,
                  height: 34,
                  fontSize: 14,
                }}
              />
            )}
            <Chip
              label="Menor preço"
              clickable
              onClick={() => setOrdemUsuario('preco')}
              aria-pressed={ordemEfetiva === 'preco'}
              sx={{
                flex: 'none',
                bgcolor: ordemEfetiva === 'preco' ? c.azulNoite : '#fff',
                color: ordemEfetiva === 'preco' ? '#fff' : c.grafite,
                border: `1.5px solid ${ordemEfetiva === 'preco' ? c.azulNoite : c.borda}`,
                height: 34,
                fontSize: 14,
              }}
            />
            <Chip
              label="Mais recentes"
              clickable
              onClick={() => setOrdemUsuario('recentes')}
              aria-pressed={ordemEfetiva === 'recentes'}
              sx={{
                flex: 'none',
                bgcolor: ordemEfetiva === 'recentes' ? c.azulNoite : '#fff',
                color: ordemEfetiva === 'recentes' ? '#fff' : c.grafite,
                border: `1.5px solid ${ordemEfetiva === 'recentes' ? c.azulNoite : c.borda}`,
                height: 34,
                fontSize: 14,
              }}
            />
            {CATS.map((k) => {
              const on = categoria === k.id;
              return (
                <Chip
                  key={k.id}
                  label={k.nome}
                  clickable
                  onClick={() => setCat(k.id)}
                  aria-pressed={on}
                  sx={{
                    flex: 'none',
                    bgcolor: on ? c.azul : k.bg,
                    color: on ? '#fff' : c.grafite,
                    border: `1.5px solid ${on ? c.azul : 'transparent'}`,
                    height: 34,
                    fontSize: 14,
                  }}
                />
              );
            })}
            {buscando && (
              <Chip
                label="Limpar"
                clickable
                onClick={limparFiltros}
                sx={{
                  flex: 'none',
                  bgcolor: '#fff',
                  color: c.azulNoite,
                  border: `1.5px solid ${c.azul}`,
                  height: 34,
                  fontSize: 14,
                }}
              />
            )}
          </Box>
        </Box>

        {/* Banner compacto opcional para informar bairro */}
        {!temBairro && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              bgcolor: c.laranjaClaro,
              border: `1.5px solid ${c.laranja}`,
              borderRadius: '14px',
              px: '12px',
              py: '7px',
              mb: '10px',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <Icon name="map" size={18} color={c.laranjaTexto} />
              <Typography sx={{ fontSize: 14, color: c.grafite, lineHeight: 1.2 }}>
                Informe seu bairro para ver a distância exata.
              </Typography>
            </Box>
            <Button
              size="compact"
              color="secondary"
              onClick={() => nav('/boas-vindas')}
              sx={{ flex: 'none', minHeight: 34, py: '4px', px: '10px', fontSize: 14, borderRadius: '10px', whiteSpace: 'nowrap' }}
            >
              Informar meu bairro
            </Button>
          </Box>
        )}

        {/* Lista de Ofertas imediatamente visível */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: '8px' }}>
          <Typography variant="sec" component="h1" sx={{ fontSize: { xs: 20, md: 24 }, lineHeight: 1.15 }}>
            {buscando
              ? `${filtradas.length} ${filtradas.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}`
              : temBairro
                ? `Ofertas em ${e.bairro}`
                : temLocalizacao
                  ? `Ofertas perto de você (${lista.length})`
                  : `Todas as ofertas (${lista.length})`}
          </Typography>
          <Typography sx={{ fontSize: 14, color: c.cinza }}>
            {ordemEfetiva === 'distancia' ? 'Mais perto' : ordemEfetiva === 'recentes' ? 'Mais recentes' : 'Menor preço'}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: { xs: '10px', md: '16px' } }}>
          {lista.map((o) => <CartaoOferta key={o.id} o={o} />)}
        </Box>

        {!lista.length && (
          <Box sx={{ textAlign: 'center', py: 4, bgcolor: c.azulClaro, borderRadius: '22px', mt: 2, border: `1.5px solid ${c.borda}` }}>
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

        {!buscando && (
          <Box sx={{ mt: 3 }}>
            <InstalarPwaBanner />

            {/* Hero / Proposta de valor movido para o final */}
            <Box
              sx={{
                bgcolor: c.azulClaro,
                borderRadius: { xs: '20px', md: '24px' },
                border: `1.5px solid ${c.borda}`,
                p: { xs: '18px 16px', md: '28px 32px' },
                mt: 2.5,
              }}
            >
              <Typography variant="h2" component="h2" sx={{ fontSize: { xs: 22, md: 28 }, color: c.azulNoite, mb: '6px' }}>
                Economize nos mercados da sua vizinhança
              </Typography>
              <Typography sx={{ fontSize: { xs: 16, md: 18 }, color: c.cinza, lineHeight: 1.35, mb: '14px' }}>
                Preços reais dos mercados locais reunidos e <b>confirmados pelos vizinhos</b>. Preços informativos: confirme na loja.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: '10px' }}>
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
                    <Typography sx={{ fontSize: 13, color: c.cinza }}>Confirmado por vizinhos</Typography>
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
          </Box>
        )}
      </Box>
    </Tela>
  );
}
