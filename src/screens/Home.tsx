import { Box, Button, ButtonBase, Chip, InputAdornment, InputBase, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SeloVerificado } from '../components/AutorOferta';
import { GradeOfertas } from '../components/GradeOfertas';
import { FolhaTodasLojas } from '../components/FolhaTodasLojas';
import { Tela } from '../components/Layout';
import { ID_LISTA_SUGESTOES, idSugestao, SugestoesBusca } from '../components/SugestoesBusca';
import { PullToRefreshAtivo } from '../components/PullToRefresh';
import { Art, Icon, Logo, LogoLoja, Pill } from '../components/ui';
import { temSeloVerificado } from '../config/featureFlags';
import { useFeatureFlags } from '../config/useFeatureFlag';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useRotuloBairroCabecalho } from '../data/useRotuloBairroCabecalho';
import { listarCampanhas } from '../data/campanhaOferta';
import { useApp } from '../data/store';
import type { Categoria, Oferta } from '../data/types';
import { chipsLojasVisiveis } from '../data/lojasHome';
import { useOfertasFiltradas, type OrdemOfertas } from '../data/useOfertasFiltradas';
import { corrigirConsulta, obterIndiceBusca, palavrasPopulares } from '../data/indiceBusca';
import { useSugestoesBusca, useValorComPausa } from '../data/useSugestoesBusca';
import { dadosQueryKeys } from '../data/dadosQueryKeys';
import { buscarMetaDados, rotuloAtualizadoEm } from '../data/metaDados';
import { hojeIsoSP, isoParaDdMm } from '../data/tempoSP';
import { useAdicionarOfertaLista } from '../lista/useAdicionarOfertaLista';
import { c, fonts, sh } from '../theme';
import type { ArtName } from '../art/art';

const CATS: { id: Categoria; nome: string; arte: ArtName }[] = [
  { id: 'hortifruti', nome: 'Hortifrúti', arte: 'hortifruti' },
  { id: 'acougue', nome: 'Açougue', arte: 'acougue' },
  { id: 'limpeza', nome: 'Limpeza', arte: 'limpeza' },
  { id: 'mercearia', nome: 'Mercearia', arte: 'mercearia' },
];

export default function Home() {
  const { cat, e, ofertas, colaboradores, seguindoColaborador, toggleSeguirColaborador, ocultarOferta, restaurarOferta, avisar } = useApp();
  const adicionarOfertaLista = useAdicionarOfertaLista();
  const { isAuthenticated, openLoginModal, requireAuth } = useAuth();
  const flags = useFeatureFlags();
  const { temLocalizacao, distanciaEfetiva, bairroGeocodado } = useGeolocalizacao();
  const { rotulo: bairroCabecalho, temBairro: temBairroCabecalho } = useRotuloBairroCabecalho();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const categoria = params.get('cat') as Categoria | null;
  const lojaSelecionada = params.get('loja');
  const campanha = params.get('campanha');
  const abaSeguindo = flags.seguirColaboradores && params.get('aba') === 'seguindo';
  const hojeDdMm = isoParaDdMm(hojeIsoSP());
  const metaQ = useQuery({
    queryKey: dadosQueryKeys.meta,
    queryFn: buscarMetaDados,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const rotuloAtualizacao = metaQ.data?.atualizadoEm
    ? rotuloAtualizadoEm(metaQ.data.atualizadoEm)
    : null;
  const carregandoMeta = metaQ.isPending && !rotuloAtualizacao;

  const temBairro = temBairroCabecalho || !!e.bairro.trim();
  const tituloBairro = bairroGeocodado || e.bairro.trim();
  const [ordemUsuario, setOrdemUsuario] = useState<OrdemOfertas | null>(null);

  // O campo de busca atualiza na hora; a lista só refiltra quando a pessoa faz uma pausa curta na digitação
  // (e com prioridade baixa), para não redesenhar os cartões a cada letra.
  const qPausado = useValorComPausa(q, 250);
  const qFiltro = useDeferredValue(qPausado);
  const { filtradas, lista, ordemEfetiva, podeOrdenarDistancia, seguidosIds, buscaAproximada } = useOfertasFiltradas({
    q: qFiltro,
    categoria,
    lojaSelecionada,
    campanha,
    abaSeguindo,
    ordemUsuario,
  });

  // Sugestões logo abaixo do campo (contam só as ofertas que ainda aparecem com os filtros atuais).
  const [focoBusca, setFocoBusca] = useState(false);
  const [sugFechada, setSugFechada] = useState(false);
  const [sugAtiva, setSugAtiva] = useState(-1);
  const ocultasSet = useMemo(() => new Set(e.ofertasOcultas ?? []), [e.ofertasOcultas]);
  const filtroSugestoes = useMemo(
    () => (o: Oferta) =>
      (!categoria || o.categoria === categoria) &&
      (!campanha || o.campanha === campanha) &&
      (!lojaSelecionada || o.mercadoId === lojaSelecionada) &&
      !ocultasSet.has(o.id),
    [categoria, campanha, lojaSelecionada, ocultasSet],
  );
  const { sugestoes, carregando: carregandoSugestoes } = useSugestoesBusca(q, focoBusca && !sugFechada && !abaSeguindo, filtroSugestoes);
  const sugestoesAbertas = focoBusca && !sugFechada && !abaSeguindo && (carregandoSugestoes || sugestoes.length > 0);

  const aplicarBusca = (val: string) => {
    setQ(val);
    const p = new URLSearchParams(params);
    if (val) p.set('q', val); else p.delete('q');
    setParams(p, { replace: true });
  };

  const escolherSugestao = (texto: string) => {
    aplicarBusca(texto);
    setSugFechada(true);
    setSugAtiva(-1);
    (document.activeElement as HTMLElement | null)?.blur?.();
  };

  const setAba = (seguindo: boolean) => {
    const p = new URLSearchParams(params);
    if (seguindo) p.set('aba', 'seguindo'); else p.delete('aba');
    setParams(p, { replace: true });
  };

  const setCat = (id: Categoria) => {
    const p = new URLSearchParams(params);
    if (categoria === id) p.delete('cat'); else p.set('cat', id);
    setParams(p, { replace: true });
  };

  const setCampanha = (nome: string) => {
    const p = new URLSearchParams(params);
    if (campanha === nome) p.delete('campanha'); else p.set('campanha', nome);
    setParams(p, { replace: true });
  };

  const campanhas = useMemo(() => listarCampanhas(ofertas), [ofertas]);

  const [folhaLojasAberta, setFolhaLojasAberta] = useState(false);

  const toggleLoja = (id: string) => {
    const p = new URLSearchParams(params);
    if (lojaSelecionada === id) p.delete('loja'); else p.set('loja', id);
    setParams(p, { replace: true });
  };

  const selecionarLoja = (id: string) => {
    const p = new URLSearchParams(params);
    p.set('loja', id);
    setParams(p, { replace: true });
  };

  const limparLoja = () => {
    const p = new URLSearchParams(params);
    p.delete('loja');
    setParams(p, { replace: true });
  };

  const lojasNaFileira = useMemo(
    () => chipsLojasVisiveis(cat.mercados, lojaSelecionada, distanciaEfetiva),
    [cat.mercados, lojaSelecionada, distanciaEfetiva],
  );

  const limparFiltros = () => {
    setQ('');
    const p = new URLSearchParams();
    if (abaSeguindo) p.set('aba', 'seguindo');
    setParams(p, { replace: true });
  };

  const colaboradoresSeguidos = useMemo(
    () => colaboradores.filter((col) => seguidosIds.includes(col.id)),
    [colaboradores, seguidosIds],
  );

  // Nada encontrado: sugere a grafia certa ("Você quis dizer") ou o que o catálogo tem.
  const { quisDizer, populares } = useMemo(() => {
    if (filtradas.length > 0 || !qFiltro.trim()) return { quisDizer: null, populares: [] as string[] };
    const indice = obterIndiceBusca(ofertas, cat.mercados);
    return {
      quisDizer: corrigirConsulta(indice, qFiltro) ?? corrigirConsulta(indice, qFiltro, 1),
      populares: palavrasPopulares(indice, 8),
    };
  }, [filtradas.length, qFiltro, ofertas, cat.mercados]);

  const buscando = !!qFiltro.trim() || !!categoria || !!lojaSelecionada || !!campanha;
  const PAGE = 48;
  const [limite, setLimite] = useState(PAGE);
  useEffect(() => {
    setLimite(PAGE);
  }, [q, categoria, lojaSelecionada, campanha, ordemEfetiva, abaSeguindo]);
  const listaPagina = useMemo(() => lista.slice(0, limite), [lista, limite]);

  // Ações dos cartões com identidade estável (assim a grade memoizada não redesenha a cada letra digitada).
  const acoesCartao = useRef({ adicionarOfertaLista, ocultarOferta, restaurarOferta, avisar });
  useEffect(() => { acoesCartao.current = { adicionarOfertaLista, ocultarOferta, restaurarOferta, avisar }; });
  const adicionarNaLista = useCallback((oferta: Oferta, cardOrigem: HTMLElement | null) => {
    acoesCartao.current.adicionarOfertaLista(oferta, cardOrigem);
  }, []);
  const ocultarComDesfazer = useCallback((oferta: Oferta) => {
    const { ocultarOferta: ocultar, restaurarOferta: restaurar, avisar: aviso } = acoesCartao.current;
    ocultar(oferta.id);
    aviso('Oferta ocultada', { label: 'Desfazer', onClick: () => restaurar(oferta.id) });
  }, []);

  return (
    <Tela>
      <PullToRefreshAtivo habilitado>
      <Box sx={{ px: { xs: '16px', sm: '24px', md: '32px' }, py: { xs: '8px', md: 2.5 }, pb: 5, maxWidth: 1240, width: '100%', minWidth: 0, boxSizing: 'border-box', mx: 'auto' }}>
        {/* Cabeçalho no mobile */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', mb: '6px', gap: '8px' }}>
          <Logo size={20} />
          <Pill
            onClick={() => nav('/boas-vindas')}
            sx={{ fontSize: 12.5, px: '12px', minHeight: 44, whiteSpace: 'nowrap' }}
            aria-label={temBairro ? `Bairro: ${bairroCabecalho}. Trocar bairro` : 'Escolher local para melhorar a distância'}
          >
            <Icon name="map" size={16} color={c.orange} /> {bairroCabecalho}
          </Pill>
        </Box>
        <Box sx={{ mb: '10px', minHeight: 16, display: 'flex', alignItems: 'center' }}>
          {carregandoMeta && (
            <Box
              aria-hidden
              sx={{ height: 12, width: 176, borderRadius: '6px', bgcolor: 'rgba(60,45,10,.08)' }}
            />
          )}
          {rotuloAtualizacao && (
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: c.muted, lineHeight: 1.2 }}>
              {rotuloAtualizacao}
            </Typography>
          )}
        </Box>

        {/* Barra de Busca afundada (relevo interno) */}
        <Box sx={{ mb: '10px' }}>
          <Box sx={{ position: 'relative' }}>
          <InputBase
            value={q}
            onChange={(ev) => {
              aplicarBusca(ev.target.value);
              setSugFechada(false);
              setSugAtiva(-1);
            }}
            onFocus={() => { setFocoBusca(true); setSugFechada(false); }}
            onBlur={() => { setFocoBusca(false); setSugAtiva(-1); }}
            onKeyDown={(ev) => {
              if (!sugestoesAbertas || !sugestoes.length) return;
              if (ev.key === 'ArrowDown') { ev.preventDefault(); setSugAtiva((i) => (i + 1) % sugestoes.length); }
              else if (ev.key === 'ArrowUp') { ev.preventDefault(); setSugAtiva((i) => (i <= 0 ? sugestoes.length - 1 : i - 1)); }
              else if (ev.key === 'Enter' && sugAtiva >= 0) { ev.preventDefault(); escolherSugestao(sugestoes[sugAtiva].texto); }
              else if (ev.key === 'Escape') { setSugFechada(true); setSugAtiva(-1); }
            }}
            placeholder="Buscar produto ou mercado (ex.: café, arroz...)"
            type="search"
            fullWidth
            inputProps={{
              'aria-label': 'O que você quer comprar hoje?',
              enterKeyHint: 'search',
              autoComplete: 'off',
              'aria-autocomplete': 'list',
              'aria-controls': sugestoesAbertas ? ID_LISTA_SUGESTOES : undefined,
              'aria-activedescendant': sugestoesAbertas && sugAtiva >= 0 ? idSugestao(sugAtiva) : undefined,
            }}
            startAdornment={<InputAdornment position="start"><Icon name="search" size={20} color={c.navy} /></InputAdornment>}
            endAdornment={
              q ? (
                <InputAdornment position="end">
                  <ButtonBase
                    onClick={() => { aplicarBusca(''); setSugAtiva(-1); }}
                    sx={{ minWidth: 44, minHeight: 44, borderRadius: '50%', color: c.muted }}
                    aria-label="Limpar busca"
                  >
                    <Icon name="x" size={18} />
                  </ButtonBase>
                </InputAdornment>
              ) : null
            }
            sx={{
              background: 'linear-gradient(180deg, #eceae2, #fbfaf6 40%)',
              boxShadow: sh.inset,
              borderRadius: '14px',
              height: { xs: 48, md: 52 },
              px: '14px',
              fontSize: { xs: 15, md: 16 },
              fontWeight: 700,
              color: c.ink,
              '& .MuiInputAdornment-root': { mr: '8px' },
              '& input': { p: 0, textOverflow: 'ellipsis' },
              '& input::-webkit-search-cancel-button': { display: 'none' },
              '& input::placeholder': { color: '#7b8498', opacity: 1 },
            }}
          />
          {sugestoesAbertas && (
            <SugestoesBusca sugestoes={sugestoes} carregando={carregandoSugestoes} ativa={sugAtiva} onEscolher={escolherSugestao} />
          )}
          </Box>

          {/* Filtros de categoria e ordenação */}
          <Box
            role="group"
            aria-label="Filtros e ordenação"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              mt: '10px',
              overflowX: 'auto',
              py: '4px',
              px: '2px',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {podeOrdenarDistancia && (
              <Chip
                icon={<Icon name="map" size={15} color={ordemEfetiva === 'distancia' ? '#fff' : c.navy} />}
                label="Mais perto"
                clickable
                onClick={() => setOrdemUsuario('distancia')}
                aria-pressed={ordemEfetiva === 'distancia'}
                sx={{ flex: 'none' }}
              />
            )}
            <Chip
              label="Menor preço registrado"
              clickable
              onClick={() => setOrdemUsuario('preco')}
              aria-pressed={ordemEfetiva === 'preco'}
              sx={{ flex: 'none' }}
            />
            <Chip
              label="Mais recentes"
              clickable
              onClick={() => setOrdemUsuario('recentes')}
              aria-pressed={ordemEfetiva === 'recentes'}
              sx={{ flex: 'none' }}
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
                  sx={{ flex: 'none' }}
                />
              );
            })}
            {campanhas.map((nome) => {
              const on = campanha === nome;
              return (
                <Chip
                  key={nome}
                  label={nome}
                  clickable
                  onClick={() => setCampanha(nome)}
                  aria-pressed={on}
                  sx={{
                    flex: 'none',
                    maxWidth: 220,
                    ...(on
                      ? {
                          bgcolor: `${c.orange} !important`,
                          color: '#fff !important',
                          borderColor: c.orange3,
                        }
                      : {
                          bgcolor: '#fff6e8',
                          borderColor: '#f0b56a',
                          color: c.orange3,
                        }),
                  }}
                />
              );
            })}
            {buscando && (
              <Chip
                label="Limpar"
                clickable
                onClick={limparFiltros}
                sx={{ flex: 'none', color: c.red }}
              />
            )}
          </Box>
        </Box>

        {/* Banner laranja elevado para informar bairro */}
        {!temBairro && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              background: `linear-gradient(180deg, #ffa447, ${c.orange} 55%, ${c.orange3})`,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55), inset 0 -2px 0 rgba(120,50,0,.2), 0 2px 0 #b85a05, 0 8px 14px rgba(184,90,5,.25)',
              borderRadius: '14px',
              px: '12px',
              py: '10px',
              mt: '6px',
              mb: '12px',
              color: '#fff',
              textShadow: '0 -1px 0 rgba(120,50,0,.4)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <Icon name="map" size={22} color="#fff" />
              <Typography sx={{ fontSize: 13.5, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
                Informe seu bairro para ver a distância exata
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="compact"
              onClick={() => nav('/boas-vindas')}
              sx={{
                flex: 'none',
                minHeight: 44,
                px: '14px',
                fontSize: 13.5,
                borderRadius: '22px',
                whiteSpace: 'nowrap',
              }}
            >
              Informar
            </Button>
          </Box>
        )}

        {/* Abas Todas / Seguindo */}
        {flags.seguirColaboradores && (
          <Box
            role="tablist"
            aria-label="Feed de ofertas"
            sx={{
              display: 'inline-flex',
              gap: '4px',
              p: '4px',
              mb: '12px',
              borderRadius: '99px',
              bgcolor: c.paper2,
              boxShadow: sh.inset,
            }}
          >
            {[
              { id: 'todas', label: 'Todas as ofertas', ativo: !abaSeguindo, onClick: () => setAba(false) },
              {
                id: 'seguindo',
                label: isAuthenticated && seguidosIds.length > 0 ? `Seguindo (${seguidosIds.length})` : 'Seguindo',
                ativo: abaSeguindo,
                onClick: () => setAba(true),
              },
            ].map((tab) => (
              <ButtonBase
                key={tab.id}
                role="tab"
                aria-selected={tab.ativo}
                onClick={tab.onClick}
                sx={{
                  px: '16px',
                  minHeight: 40,
                  borderRadius: '99px',
                  fontFamily: 'inherit',
                  fontWeight: 800,
                  fontSize: 14.5,
                  color: tab.ativo ? c.branco : c.navy,
                  background: tab.ativo ? `linear-gradient(180deg, ${c.navy3}, ${c.navy2})` : 'transparent',
                  boxShadow: tab.ativo ? sh.pressed : 'none',
                }}
              >
                {tab.label}
              </ButtonBase>
            ))}
          </Box>
        )}

        {/* Fileira de lojas + atalho sempre visível para ver todas */}
        {lojasNaFileira.length > 0 && (
          <Box sx={{ mb: '10px' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', mb: '4px' }}>
              <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 13.5, color: c.navy }}>
                Lojas perto de você
              </Typography>
              <ButtonBase
                onClick={() => setFolhaLojasAberta(true)}
                sx={{
                  flex: 'none',
                  minHeight: 44,
                  px: '8px',
                  borderRadius: '10px',
                  fontFamily: 'inherit',
                  fontWeight: 800,
                  fontSize: 13.5,
                  color: c.navy,
                  whiteSpace: 'nowrap',
                }}
              >
                Ver todas
              </ButtonBase>
            </Box>
            <Box
              role="group"
              aria-label="Lojas mais próximas"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                overflowX: 'auto',
                py: '4px',
                px: '2px',
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
              }}
            >
              {lojasNaFileira.map((m) => {
                const ativo = lojaSelecionada === m.id;
                return (
                  <ButtonBase
                    key={m.id}
                    onClick={() => toggleLoja(m.id)}
                    aria-pressed={ativo}
                    sx={{
                      flex: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      minHeight: 40,
                      px: '10px',
                      borderRadius: '99px',
                      fontFamily: 'inherit',
                      fontWeight: 800,
                      fontSize: 13.5,
                      whiteSpace: 'nowrap',
                      color: ativo ? c.branco : c.navy,
                      background: ativo
                        ? `linear-gradient(180deg, ${c.navy3}, ${c.navy2})`
                        : `linear-gradient(180deg, ${c.branco}, ${c.paper2})`,
                      border: `2px solid ${ativo ? c.navy : c.borda}`,
                      boxShadow: ativo ? sh.pressed : sh.raised,
                      transition: 'transform .08s, box-shadow .08s',
                      '&:active': { transform: 'translateY(2px)', boxShadow: sh.pressed },
                    }}
                  >
                    <LogoLoja m={m} size={22} />
                    <span>{m.nomeCurto}</span>
                  </ButtonBase>
                );
              })}
              <ButtonBase
                onClick={() => setFolhaLojasAberta(true)}
                aria-label="Ver todas as lojas"
                sx={{
                  flex: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  minHeight: 40,
                  px: '12px',
                  borderRadius: '99px',
                  fontFamily: 'inherit',
                  fontWeight: 800,
                  fontSize: 13.5,
                  whiteSpace: 'nowrap',
                  color: c.navy,
                  background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`,
                  border: `2px dashed ${c.navy}`,
                  boxShadow: sh.raised,
                  transition: 'transform .08s, box-shadow .08s',
                  '&:active': { transform: 'translateY(2px)', boxShadow: sh.pressed },
                }}
              >
                <Icon name="list" size={18} color={c.navy} />
                <span>Ver todas as lojas</span>
              </ButtonBase>
            </Box>
          </Box>
        )}

        {/* Cabeçalho da lista de ofertas */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', mt: '6px', mb: '10px', gap: '4px 8px' }}>
          <Typography variant="sec" component="h1" sx={{ fontSize: { xs: 21, md: 24 }, lineHeight: 1.1 }}>
            {abaSeguindo
              ? 'Ofertas de quem você segue'
              : buscando
                ? `${filtradas.length} ${filtradas.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}`
                : temBairro
                  ? `Ofertas em ${tituloBairro}`
                  : temLocalizacao
                    ? `Ofertas perto de você (${lista.length})`
                    : `Todas as ofertas (${lista.length})`}
          </Typography>
          <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.muted }}>
            {abaSeguindo
              ? 'mais recentes'
              : ordemEfetiva === 'distancia'
                ? 'mais perto primeiro'
                : ordemEfetiva === 'recentes'
                  ? 'mais recentes'
                  : `Menor preço entre as ofertas registradas no app em ${hojeDdMm}`}
          </Typography>
        </Box>

        {!abaSeguindo && buscaAproximada && (
          <Box
            role="status"
            sx={{ mb: '10px', p: '10px 12px', borderRadius: '14px', bgcolor: c.laranjaClaro, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px' }}
          >
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: c.muted, flex: '1 1 160px' }}>
              {filtradas.length > 0
                ? <>Não achei “{buscaAproximada.digitado}”. Mostrando resultados parecidos.</>
                : <>Nenhuma oferta parecida com “{buscaAproximada.digitado}” neste filtro.</>}
            </Typography>
            <ButtonBase
              onClick={() => aplicarBusca(buscaAproximada.corrigida)}
              sx={{ minHeight: 44, px: '4px', fontFamily: 'inherit', fontWeight: 800, fontSize: 14.5, color: c.orange3, textAlign: 'left' }}
            >
              <span>Você quis dizer: <u>{buscaAproximada.corrigida}</u>?</span>
            </ButtonBase>
          </Box>
        )}

        {abaSeguindo && !isAuthenticated ? (
          <Box sx={{ textAlign: 'center', py: 4, px: 2, background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`, boxShadow: sh.card, borderRadius: '20px', mt: 1 }}>
            <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 22, color: c.navy }}>
              Entre para acompanhar colaboradores
            </Typography>
            <Typography sx={{ color: c.muted, fontSize: 15, mt: 0.75, maxWidth: 440, mx: 'auto' }}>
              Faça login para seguir vizinhos verificados e ver aqui as ofertas recentes publicadas por eles.
            </Typography>
            <Button
              size="compact"
              sx={{ mt: 2, minHeight: 44, borderRadius: '22px', px: 3 }}
              onClick={() => openLoginModal({ reason: 'Entre na sua conta para seguir colaboradores e ver o feed Seguindo.' })}
            >
              Entrar na conta
            </Button>
          </Box>
        ) : abaSeguindo && seguidosIds.length === 0 ? (
          <Box sx={{ p: { xs: 2, md: 3 }, background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`, boxShadow: sh.card, borderRadius: '20px', mt: 1 }}>
            <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 21, color: c.navy }}>
              Você ainda não segue ninguém
            </Typography>
            <Typography sx={{ color: c.muted, fontSize: 14.5, mt: 0.5, mb: 2 }}>
              Toque no nome de um colaborador nas ofertas ou comece seguindo vizinhos da comunidade abaixo:
            </Typography>
            {!colaboradores.length ? (
              <Typography sx={{ color: c.muted, fontSize: 15, fontWeight: 700, textAlign: 'center', py: 2 }}>
                Ainda não há colaboradores verificados para seguir. Quando houver perfis públicos, eles aparecerão aqui.
              </Typography>
            ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: '10px' }}>
              {colaboradores.map((col) => {
                const verif = temSeloVerificado(flags, col);
                const jaSegue = seguindoColaborador(col.id);
                return (
                  <Box
                    key={col.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      p: '10px 12px',
                      borderRadius: '14px',
                      bgcolor: c.paper,
                      border: `1px solid ${c.borda}`,
                      boxShadow: sh.raised,
                    }}
                  >
                    <ButtonBase
                      onClick={() => nav(`/colaborador/${col.id}`)}
                      sx={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0, textAlign: 'left', borderRadius: '10px', p: '2px' }}
                    >
                      <Box sx={{ width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', bgcolor: c.azulClaro, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Art name={col.avatarArte ?? 'avatarLucia'} w={42} semSelo />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <Typography sx={{ fontWeight: 800, fontSize: 15, color: c.navy }} noWrap>{col.nome}</Typography>
                          {verif && <SeloVerificado compacto />}
                        </Box>
                        <Typography sx={{ fontSize: 12.5, color: c.muted }}>
                          {col.ofertasAprovadas} ofertas aprovadas · {col.seguidores} seguidores
                        </Typography>
                      </Box>
                    </ButtonBase>
                    <Button
                      size="compact"
                      variant={jaSegue ? 'outlined' : 'contained'}
                      color={jaSegue ? 'success' : 'primary'}
                      onClick={() => requireAuth(() => { toggleSeguirColaborador(col.id); }, `Entre na sua conta para seguir ${col.nome}.`)}
                      sx={{ minHeight: 38, px: '12px', fontSize: 13, borderRadius: '19px', flex: 'none' }}
                    >
                      {jaSegue ? 'Seguindo' : 'Seguir'}
                    </Button>
                  </Box>
                );
              })}
            </Box>
            )}
          </Box>
        ) : (
          <>
            {abaSeguindo && colaboradoresSeguidos.length > 0 && (
              <Box sx={{ display: 'flex', gap: '8px', overflowX: 'auto', pb: '10px', mb: '4px' }}>
                {colaboradoresSeguidos.map((col) => (
                  <Chip
                    key={col.id}
                    label={col.nome}
                    clickable
                    onClick={() => nav(`/colaborador/${col.id}`)}
                    sx={{ flex: 'none', fontWeight: 800 }}
                  />
                ))}
              </Box>
            )}

            <GradeOfertas itens={listaPagina} onAdicionar={adicionarNaLista} onOcultar={ocultarComDesfazer} />

            {lista.length > limite && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <Button size="compact" onClick={() => setLimite((n) => n + PAGE)}>
                  Mostrar mais ofertas ({lista.length - limite} restantes)
                </Button>
              </Box>
            )}

            {!lista.length && (
              <Box sx={{ textAlign: 'center', py: 4, px: 2, background: `linear-gradient(180deg, ${c.branco}, ${c.paper2})`, boxShadow: sh.card, borderRadius: '20px', mt: 2 }}>
                <Art name="cameraTag" w={140} h={105} />
                <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 22, color: c.navy, mt: 2 }}>
                  Nenhuma oferta encontrada
                </Typography>
                <Typography sx={{ color: c.muted, fontSize: 15.5, px: 2, mt: 0.5, maxWidth: 480, mx: 'auto' }}>
                  {abaSeguindo
                    ? 'Quem você segue ainda não publicou ofertas públicas que combinem com este filtro. Ofertas anônimas não aparecem aqui.'
                    : 'Não encontramos essa oferta no momento. Viu esse produto barato em algum mercado? Envie uma foto da etiqueta e ajude seus vizinhos!'}
                </Typography>
                {!abaSeguindo && qFiltro.trim() && (
                  <Box sx={{ mt: 1.5 }}>
                    {quisDizer && !buscaAproximada && (
                      <ButtonBase
                        onClick={() => aplicarBusca(quisDizer)}
                        sx={{ minHeight: 44, px: '12px', fontFamily: 'inherit', fontWeight: 800, fontSize: 16, color: c.orange3 }}
                      >
                        <span>Você quis dizer: <u>{quisDizer}</u>?</span>
                      </ButtonBase>
                    )}
                    {(!quisDizer || buscaAproximada) && populares.length > 0 && (
                      <>
                        <Typography sx={{ color: c.muted, fontSize: 14, fontWeight: 700, mb: '6px' }}>Que tal buscar por:</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
                          {populares.map((nome) => (
                            <Chip key={nome} label={nome} clickable onClick={() => aplicarBusca(nome)} />
                          ))}
                        </Box>
                      </>
                    )}
                  </Box>
                )}
                <Button variant="contained" color="secondary" onClick={() => nav('/contribuir')} sx={{ mt: 2.5, minHeight: 48, borderRadius: '24px' }} startIcon={<Icon name="plus" size={20} color={c.branco} />}>
                  Contribuir com oferta
                </Button>
              </Box>
            )}
          </>
        )}

        {!buscando && (
          <Box sx={{ mt: 3 }}>
            {/* Proposta de valor */}
            <Box
              sx={{
                background: `linear-gradient(180deg, #fff, ${c.paper2})`,
                boxShadow: sh.card,
                borderRadius: { xs: '18px', md: '22px' },
                p: { xs: '16px', md: '24px 28px' },
                mt: 2,
              }}
            >
              <Typography variant="h2" component="h2" sx={{ fontSize: { xs: 21, md: 26 }, color: c.navy, mb: '6px' }}>
                Economize nos mercados da sua vizinhança
              </Typography>
              <Typography sx={{ fontSize: { xs: 14.5, md: 16 }, color: c.muted, lineHeight: 1.35, mb: '14px' }}>
                Preços reais dos mercados locais reunidos e <b>confirmados pelos vizinhos</b>. Preços informativos: confirme na loja.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, gap: '10px' }}>
                <Box sx={{ bgcolor: c.paper, p: '12px', borderRadius: '14px', boxShadow: sh.raised, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box sx={{ color: c.navy, display: 'flex', bgcolor: c.azulClaro, p: '8px', borderRadius: '10px' }}><Icon name="home" size={20} color={c.navy} /></Box>
                  <Box>
                    <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 16, color: c.navy, lineHeight: 1.1 }}>Mercados Locais</Typography>
                    <Typography sx={{ fontSize: 12.5, color: c.muted }}>Perto de você</Typography>
                  </Box>
                </Box>
                <Box sx={{ bgcolor: c.paper, p: '12px', borderRadius: '14px', boxShadow: sh.raised, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box sx={{ color: c.green, display: 'flex', bgcolor: c.verdeClaro, p: '8px', borderRadius: '10px' }}><Icon name="check" size={20} color={c.green} /></Box>
                  <Box>
                    <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 16, color: c.navy, lineHeight: 1.1 }}>Joinha Real</Typography>
                    <Typography sx={{ fontSize: 12.5, color: c.muted }}>Confirmado por vizinhos</Typography>
                  </Box>
                </Box>
                <Box sx={{ bgcolor: c.paper, p: '12px', borderRadius: '14px', boxShadow: sh.raised, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box sx={{ color: c.orange3, display: 'flex', bgcolor: c.laranjaClaro, p: '8px', borderRadius: '10px' }}><Icon name="plus" size={20} color={c.orange3} /></Box>
                  <Box>
                    <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 16, color: c.navy, lineHeight: 1.1 }}>Colaborativo</Typography>
                    <Typography sx={{ fontSize: 12.5, color: c.muted }}>Feito pela vizinhança</Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        )}
      </Box>
      </PullToRefreshAtivo>
      <FolhaTodasLojas
        aberto={folhaLojasAberta}
        onFechar={() => setFolhaLojasAberta(false)}
        mercados={cat.mercados}
        ofertas={ofertas}
        dist={distanciaEfetiva}
        lojaSelecionada={lojaSelecionada}
        onSelecionar={selecionarLoja}
        onLimpar={limparLoja}
      />
    </Tela>
  );
}
