import { Box, Button, ButtonBase, InputBase, Snackbar, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery } from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../config/useFeatureFlag';
import { Tela } from '../components/Layout';
import { Art, Icon, LogoLoja } from '../components/ui';
import { useGeolocalizacao } from '../data/geolocalizacao';
import { useApp } from '../data/store';
import type { ItemLista, Mercado } from '../data/types';
import { brl, distancia } from '../data/util';
import { AcoesInlineItemLista, BotaoExcluirItemLista, LinhaListaDeslizavel } from '../lista/LinhaListaDeslizavel';
import { opcoesUnidadeGrupoLista, resolverLinhasLista, type LinhaListaResolvida } from '../lista/resolverLinhaLista';
import { SeletorUnidadeLista } from '../lista/SeletorUnidadeLista';
import { c, fonts, sh } from '../theme';

function precoCurto(v: number) {
  return v.toFixed(2).replace('.', ',');
}

function LinhaPad({
  l,
  nomeMercado,
  mostrarMercado,
  acoesAbertas,
  onToggleAcoes,
  onMarcar,
  onVer,
  onExcluir,
}: {
  l: LinhaListaResolvida;
  nomeMercado?: string;
  mostrarMercado?: boolean;
  acoesAbertas: boolean;
  onToggleAcoes: () => void;
  onMarcar: () => void;
  onVer: () => void;
  onExcluir: () => void;
}) {
  const sub = l.avisoUnidade ?? (mostrarMercado && nomeMercado ? nomeMercado : l.nota);
  const subCor = l.avisoUnidade ? c.laranjaTexto : c.muted;

  return (
    <Box
      data-lista-item-id={l.item.id}
      sx={{
        height: 48,
        display: 'flex',
        alignItems: 'center',
        pr: acoesAbertas ? '10px' : '16px',
        pl: '6px',
        position: 'relative',
      }}
    >
      {/* Checkbox manuscrito com área de toque 44x44 */}
      <ButtonBase
        onClick={onMarcar}
        role="checkbox"
        aria-checked={l.item.feito}
        aria-label={`${l.item.feito ? 'Desmarcar' : 'Marcar'} ${l.item.texto}`}
        sx={{
          width: 44,
          height: 44,
          borderRadius: '10px',
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <span className={`skeuo-pad-cb${l.item.feito ? ' is-done' : ''}`} />
      </ButtonBase>

      {/* Texto manuscrito Caveat + preço */}
      <ButtonBase
        data-lista-linha-corpo=""
        onClick={onToggleAcoes}
        aria-expanded={acoesAbertas}
        sx={{
          flex: 1,
          minHeight: 44,
          pl: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          textAlign: 'left',
          fontFamily: fonts.hand,
          color: l.item.feito ? c.muted : c.azul,
          borderRadius: '8px',
          minWidth: 0,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: '6px' }}>
          <Box
            component="span"
            sx={{
              fontFamily: fonts.hand,
              fontWeight: 600,
              fontSize: 26,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              ...(l.item.feito && {
                textDecoration: 'line-through',
                textDecorationThickness: '2px',
                textDecorationColor: 'rgba(200,50,31,.8)',
              }),
            }}
          >
            {l.item.texto}
          </Box>
          {!acoesAbertas && sub && !l.item.feito && (
            <Box
              component="span"
              sx={{
                fontFamily: fonts.body,
                fontSize: 11,
                fontWeight: 700,
                color: subCor,
                whiteSpace: 'nowrap',
                flex: 'none',
                display: { xs: l.avisoUnidade ? 'inline' : 'none', sm: 'inline' },
              }}
            >
              · {sub}
            </Box>
          )}
        </Box>
        {!acoesAbertas && (
          <Box
            component="span"
            sx={{
              fontFamily: fonts.hand,
              fontSize: 25,
              fontWeight: 700,
              lineHeight: 1,
              flex: 'none',
              whiteSpace: 'nowrap',
              ...(l.item.feito && {
                textDecoration: 'line-through',
                textDecorationThickness: '2px',
                textDecorationColor: 'rgba(200,50,31,.8)',
              }),
            }}
          >
            {l.melhor ? precoCurto(l.melhor.preco) : '—'}
          </Box>
        )}
      </ButtonBase>

      {acoesAbertas ? (
        <AcoesInlineItemLista
          podeVer={!!l.melhor}
          onVer={onVer}
          onExcluir={onExcluir}
        />
      ) : (
        <BotaoExcluirItemLista onClick={onExcluir} />
      )}
    </Box>
  );
}

export default function Lista() {
  const { e, set, ofertas, mercado, cat, avisar } = useApp();
  const { distanciaEfetiva, temLocalizacao } = useGeolocalizacao();
  const { guard } = usePermissions();
  const nav = useNavigate();
  const [novo, setNovo] = useState('');
  const [itemAcoesId, setItemAcoesId] = useState<string | null>(null);
  const [snackExcluido, setSnackExcluido] = useState(false);
  const undoLista = useRef<{ item: ItemLista; index: number } | null>(null);
  const desktopLargo = useMediaQuery('(min-width:900px)');
  const [seletorUnidade, setSeletorUnidade] = useState<{
    redeKey: string;
    tituloRede: string;
    mercadoAtualId: string;
    linhas: LinhaListaResolvida[];
  } | null>(null);

  const linhas: LinhaListaResolvida[] = useMemo(
    () => resolverLinhasLista(
      e.lista,
      ofertas,
      mercado,
      distanciaEfetiva,
      e.listaUnidadePorRede,
      temLocalizacao,
      e.bairro,
    ),
    [e.lista, e.listaUnidadePorRede, e.bairro, ofertas, mercado, distanciaEfetiva, temLocalizacao],
  );

  const total = linhas.reduce((s, l) => s + (l.melhor?.preco ?? 0), 0);
  const faltaComprar = linhas.reduce((s, l) => s + (!l.item.feito ? (l.melhor?.preco ?? 0) : 0), 0);
  const economia = linhas.reduce((s, l) => s + (l.melhor ? Math.max(0, l.melhor.mediaBairro - l.melhor.preco) : 0), 0);
  const feitosCount = e.lista.filter((i) => i.feito).length;

  const grupos = useMemo(() => {
    const g = new Map<string, LinhaListaResolvida[]>();
    for (const l of linhas) {
      const k = l.mercadoGrupoId;
      g.set(k, [...(g.get(k) ?? []), l]);
    }
    return [...g.entries()]
      .map(([k, ls]) => ({
        m: mercado(k),
        ls,
        redeKey: ls.find((x) => x.redeKey)?.redeKey,
        tituloRede: (() => {
          const m0 = mercado(k);
          return m0?.rede?.trim() || m0?.nomeCurto || 'Rede';
        })(),
      }))
      .sort((a, b) => (a.m ? distanciaEfetiva(a.m) : 9e9) - (b.m ? distanciaEfetiva(b.m) : 9e9));
  }, [linhas, mercado, distanciaEfetiva]);

  const escolherUnidadeGrupo = useCallback((redeKey: string, mercadoId: string) => {
    set((s) => ({
      ...s,
      listaUnidadePorRede: { ...(s.listaUnidadePorRede ?? {}), [redeKey]: mercadoId },
    }));
  }, [set]);

  const opcoesSeletor = seletorUnidade
    ? opcoesUnidadeGrupoLista(seletorUnidade.linhas, mercado, distanciaEfetiva)
    : [];
  const temUnidadesParciaisSeletor = seletorUnidade
    ? opcoesSeletor.some((o) => !o.validaParaTodos)
    : false;

  const adicionar = (ev: FormEvent) => {
    ev.preventDefault();
    const t = novo.trim();
    if (!t) return;
    set((s) => ({ ...s, lista: [...s.lista, { id: Date.now().toString(36), texto: t, feito: false }] }));
    setNovo('');
  };

  const marcar = (id: string) =>
    set((s) => ({ ...s, lista: s.lista.map((i) => (i.id === id ? { ...i, feito: !i.feito } : i)) }));

  const limparFeitos = () =>
    set((s) => ({ ...s, lista: s.lista.filter((i) => !i.feito) }));

  const excluirItem = useCallback((id: string) => {
    setItemAcoesId((atual) => (atual === id ? null : atual));
    set((s) => {
      const index = s.lista.findIndex((i) => i.id === id);
      if (index < 0) return s;
      undoLista.current = { item: s.lista[index], index };
      return { ...s, lista: s.lista.filter((i) => i.id !== id) };
    });
    setSnackExcluido(true);
  }, [set]);

  const toggleAcoesItem = useCallback((id: string) => {
    setItemAcoesId((atual) => (atual === id ? null : id));
  }, []);

  const verItem = useCallback((ofertaId: string) => {
    setItemAcoesId(null);
    guard('verDetalhe', () => nav(`/oferta/${ofertaId}`), 'Entre para ver os detalhes desta oferta.');
  }, [guard, nav]);

  const fecharAcoes = useCallback(() => setItemAcoesId(null), []);

  useEffect(() => {
    if (!itemAcoesId) return;
    const onPointerDown = (ev: PointerEvent) => {
      const alvo = ev.target as HTMLElement | null;
      if (!alvo) return;
      const itemEl = alvo.closest('[data-lista-item-id]');
      const naLinhaAtiva = itemEl?.getAttribute('data-lista-item-id') === itemAcoesId;
      if (naLinhaAtiva && !alvo.closest('[role="checkbox"]')) return;
      if (alvo.closest('[data-lista-linha-corpo]')) return;
      setItemAcoesId(null);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setItemAcoesId(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [itemAcoesId]);

  const desfazerExclusao = useCallback(() => {
    const u = undoLista.current;
    if (!u) return;
    set((s) => {
      const lista = [...s.lista];
      const at = Math.min(u.index, lista.length);
      lista.splice(at, 0, u.item);
      return { ...s, lista };
    });
    undoLista.current = null;
    setSnackExcluido(false);
  }, [set]);

  const fecharSnackExclusao = useCallback(() => {
    setSnackExcluido(false);
    undoLista.current = null;
  }, []);

  const compartilharLista = async () => {
    if (!linhas.length) {
      avisar('Adicione itens à sua lista antes de compartilhar.');
      return;
    }
    const texto = [
      'Minha lista — Oferta do Bairro',
      ...linhas.map((l) => `${l.item.feito ? '[x]' : '[ ]'} ${l.item.texto}${l.melhor ? ` (${brl(l.melhor.preco)})` : ''}`),
      `Total estimado: ${brl(total)}`,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Minha lista — Oferta do Bairro', text: texto });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto);
        avisar('Lista copiada para compartilhar!');
        return;
      }
    } catch {
      // usuário cancelou compartilhamento
    }
    avisar('Lista pronta para compartilhar.');
  };

  const renderLinha = (l: LinhaListaResolvida, mostrarMercado?: boolean) => {
    const m = l.melhor ? mercado(l.melhor.mercadoId) : undefined;
    return (
      <LinhaListaDeslizavel
        key={l.item.id}
        onExcluir={() => excluirItem(l.item.id)}
        onIniciarSwipe={fecharAcoes}
        desabilitarDeslize={desktopLargo}
      >
        <LinhaPad
          l={l}
          nomeMercado={m?.nomeCurto}
          mostrarMercado={mostrarMercado}
          acoesAbertas={itemAcoesId === l.item.id}
          onToggleAcoes={() => toggleAcoesItem(l.item.id)}
          onMarcar={() => marcar(l.item.id)}
          onVer={() => l.melhor && verItem(l.melhor.id)}
          onExcluir={() => excluirItem(l.item.id)}
        />
      </LinhaListaDeslizavel>
    );
  };

  const CabecalhoGrupo = ({
    m,
    ls,
    redeKey,
    tituloRede,
  }: {
    m?: Mercado;
    ls: LinhaListaResolvida[];
    redeKey?: string;
    tituloRede: string;
  }) => {
    const podeTrocar = !!m && !!redeKey && ls.some((l) => l.unidadesValidas.length > 0);
    return (
      <Box
        sx={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          pl: '66px',
          pr: '16px',
        }}
      >
        <LogoLoja m={m} size={24} />
        {podeTrocar ? (
          <ButtonBase
            onClick={() => setSeletorUnidade({
              redeKey: redeKey!,
              tituloRede,
              mercadoAtualId: m!.id,
              linhas: ls,
            })}
            aria-haspopup="dialog"
            aria-label={`Trocar unidade: ${m!.nomeCurto}`}
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 44,
              justifyContent: 'flex-start',
              gap: '4px',
              borderRadius: '10px',
              px: '4px',
            }}
          >
            <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 17, color: c.navy, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {m!.nomeCurto}
            </Typography>
            <Box component="span" sx={{ fontSize: 11, fontWeight: 800, color: c.muted, flex: 'none' }} aria-hidden="true">
              ▾
            </Box>
          </ButtonBase>
        ) : (
          <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 17, color: c.navy, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {m ? m.nomeCurto : 'Sem oferta encontrada'}
          </Typography>
        )}
        <Typography sx={{ fontSize: 12, fontWeight: 800, color: c.muted, whiteSpace: 'nowrap' }}>
          {m ? `${distancia(distanciaEfetiva(m))} · ` : ''}{ls.length} {ls.length === 1 ? 'item' : 'itens'}
        </Typography>
      </Box>
    );
  };

  return (
    <Tela>
      <Box sx={{ maxWidth: 1060, mx: 'auto', width: '100%', px: { xs: '16px', md: '32px' }, py: { xs: '8px', md: 3 }, pb: 5 }}>
        {/* Cabeçalho Minha lista */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', mb: '10px' }}>
          <Typography
            variant="h1"
            sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: { xs: 24, md: 30 }, color: c.navy, flex: 1 }}
          >
            Minha lista
          </Typography>

          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: 30,
              px: '11px',
              borderRadius: '15px',
              fontSize: 13,
              fontWeight: 800,
              color: c.navy,
              background: 'linear-gradient(180deg, #eef3fb, #d9e4f5)',
              boxShadow: sh.pill,
            }}
          >
            <Icon name="list" size={14} color={c.navy} />
            {e.lista.length} {e.lista.length === 1 ? 'item' : 'itens'}
          </Box>

          <ButtonBase
            onClick={compartilharLista}
            aria-label="Compartilhar lista"
            sx={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              color: c.navy,
              background: 'linear-gradient(180deg, #ffffff, #f0ecdf)',
              boxShadow: sh.raised,
              transition: 'transform .08s, box-shadow .08s',
              '&:active': { transform: 'translateY(3px)', boxShadow: sh.pressed },
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c.navy} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 15V4M8 8l4-4 4 4" />
              <path d="M5 12v7.5h14V12" />
            </svg>
          </ButtonBase>
        </Box>

        <Box sx={{ display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: '1fr 340px' }, gap: { md: 4 }, alignItems: 'start' }}>
          {/* Coluna 1: Toggle + Bloco de notas pautado */}
          <Box>
            <ToggleButtonGroup
              exclusive
              value={e.visaoLista}
              onChange={(_, v) => {
                if (!v) return;
                setItemAcoesId(null);
                set((s) => ({ ...s, visaoLista: v }));
              }}
              aria-label="Agrupar a lista"
              sx={{ display: 'flex', mb: '14px' }}
            >
              <ToggleButton value="item">Por item</ToggleButton>
              <ToggleButton value="mercado">Por mercado</ToggleButton>
            </ToggleButtonGroup>

            {/* Bloco pautado com furos e linha de margem */}
            <Box sx={{ position: 'relative', mt: '6px' }}>
              <Box className="skeuo-pad">
                <div className="skeuo-pad-holes" aria-hidden="true">
                  <i /><i /><i /><i /><i /><i />
                </div>

                {e.lista.length > 0 && (
                  <Box
                    component="span"
                    sx={{
                      position: 'absolute',
                      right: 12,
                      top: -6,
                      transform: 'rotate(7deg)',
                      fontFamily: fonts.title,
                      fontWeight: 800,
                      fontSize: 11.5,
                      color: c.green,
                      bgcolor: 'rgba(255,253,244,.92)',
                      border: `2.5px solid ${c.green}`,
                      borderRadius: '8px',
                      px: '8px',
                      py: '2px',
                      opacity: 0.9,
                      letterSpacing: '.5px',
                      pointerEvents: 'none',
                    }}
                  >
                    {feitosCount} DE {e.lista.length} NO CARRINHO
                  </Box>
                )}

                <Typography
                  component="h2"
                  sx={{
                    fontFamily: fonts.hand,
                    fontWeight: 700,
                    fontSize: 34,
                    color: '#1c3f8f',
                    lineHeight: 1,
                    pl: '66px',
                    pr: '20px',
                    pb: '4px',
                    transform: 'rotate(-0.8deg)',
                  }}
                >
                  Compras da semana
                </Typography>

                <Box className="skeuo-pad-rules" sx={{ mt: '2px' }}>
                  {!e.lista.length && (
                    <Box sx={{ textAlign: 'center', py: 3, pl: '64px', pr: '20px' }}>
                      <Art name="mercearia" w={72} />
                      <Typography sx={{ fontFamily: fonts.hand, fontSize: 26, fontWeight: 700, color: '#1d3a8a', mt: 1 }}>
                        Sua lista está vazia
                      </Typography>
                      <Typography sx={{ fontSize: 13.5, color: c.muted }}>
                        Escreva abaixo o que precisa comprar e a gente mostra o menor preço.
                      </Typography>
                    </Box>
                  )}

                  {e.visaoLista === 'mercado'
                    ? grupos.map(({ m, ls, redeKey, tituloRede }) => (
                        <Box key={m?.id ?? '_'}>
                          <CabecalhoGrupo m={m} ls={ls} redeKey={redeKey} tituloRede={tituloRede} />
                          {ls.map((l) => renderLinha(l))}
                        </Box>
                      ))
                    : linhas.map((l) => renderLinha(l, true))}

                  {/* Linha inline para escrever novo item */}
                  <Box
                    component="form"
                    onSubmit={adicionar}
                    sx={{
                      height: 48,
                      display: 'flex',
                      alignItems: 'center',
                      pr: '12px',
                      pl: '6px',
                      gap: '4px',
                    }}
                  >
                    <Box sx={{ width: 44, height: 44, display: 'grid', placeItems: 'center', flex: 'none' }} aria-hidden="true">
                      <Box
                        component="span"
                        sx={{
                          width: 26,
                          height: 26,
                          borderRadius: '7px',
                          border: '2.5px dashed #b5bfdc',
                          transform: 'rotate(-3deg)',
                        }}
                      />
                    </Box>
                    <InputBase
                      value={novo}
                      onChange={(ev) => setNovo(ev.target.value)}
                      placeholder="+ escrever novo item…"
                      fullWidth
                      inputProps={{ 'aria-label': 'Item para comprar', enterKeyHint: 'done' }}
                      sx={{
                        pl: '16px',
                        fontFamily: fonts.hand,
                        fontWeight: 600,
                        fontSize: 26,
                        color: '#1d3a8a',
                        '& input': { p: 0 },
                        '& input::placeholder': { color: '#9aa6c9', opacity: 1 },
                      }}
                    />
                    {novo.trim() && (
                      <Button type="submit" size="compact" color="secondary" sx={{ minHeight: 44, px: '14px', flex: 'none', borderRadius: '10px' }}>
                        Adicionar
                      </Button>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>

            {e.lista.some((i) => i.feito) && (
              <Button variant="outlined" size="compact" fullWidth sx={{ mt: '16px', minHeight: 44 }} onClick={limparFeitos}>
                Tirar os itens marcados
              </Button>
            )}
          </Box>

          {/* Coluna 2: Totalizador navy + Ações */}
          <Box sx={{ position: { md: 'sticky' }, top: { md: 92 }, mt: { xs: '18px', md: 0 } }}>
            {!!e.lista.length && (
              <Box
                sx={{
                  borderRadius: '16px',
                  p: '14px 16px',
                  color: '#fff',
                  background: `linear-gradient(180deg, ${c.navy2}, ${c.navy3})`,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,0,0,.25), 0 3px 0 #061738, 0 10px 16px rgba(13,42,92,.3)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <Box>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, opacity: 0.82, mb: '2px', color: '#fff' }}>
                      Total estimado
                    </Typography>
                    <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 30, lineHeight: 1, color: '#fff', textShadow: '0 -1px 0 rgba(0,0,0,.4)' }}>
                      {brl(total)}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, opacity: 0.82, mb: '2px', color: '#fff' }}>
                      Falta comprar
                    </Typography>
                    <Typography sx={{ fontFamily: fonts.title, fontWeight: 800, fontSize: 21, lineHeight: 1, color: c.tag, textShadow: '0 -1px 0 rgba(0,0,0,.4)' }}>
                      {brl(faltaComprar)}
                    </Typography>
                  </Box>
                </Box>

                {economia > 0.009 && (
                  <Box sx={{ mt: '10px', pt: '8px', borderTop: '1px solid rgba(255,255,255,.18)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <Box component="span" sx={{ opacity: 0.88 }}>Economia estimada ({cat.mercados.length} mercados)</Box>
                    <Box component="b" sx={{ color: '#8ff0b3', fontSize: 14 }}>{brl(economia)}</Box>
                  </Box>
                )}
              </Box>
            )}

            {/* Botões de ação */}
            <Box sx={{ display: 'flex', gap: '10px', mt: '14px' }}>
              <Button
                variant="outlined"
                onClick={compartilharLista}
                sx={{ flex: 1, minHeight: 48, fontSize: 14.5, px: '10px' }}
                startIcon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c.navy} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 15V4M8 8l4-4 4 4" />
                    <path d="M5 12v7.5h14V12" />
                  </svg>
                }
              >
                Compartilhar lista
              </Button>
              <Button
                color="secondary"
                onClick={() => nav('/mapa')}
                sx={{ flex: 1, minHeight: 48, fontSize: 14.5, px: '10px' }}
                startIcon={<Icon name="map" size={18} color="#fff" />}
              >
                Ver no mapa
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      <SeletorUnidadeLista
        aberto={!!seletorUnidade}
        onFechar={() => setSeletorUnidade(null)}
        tituloRede={seletorUnidade?.tituloRede ?? ''}
        mercadoAtualId={seletorUnidade?.mercadoAtualId}
        opcoes={opcoesSeletor}
        temUnidadesParciais={temUnidadesParciaisSeletor}
        onEscolher={(mercadoId) => {
          if (seletorUnidade) escolherUnidadeGrupo(seletorUnidade.redeKey, mercadoId);
        }}
      />

      <Snackbar
        open={snackExcluido}
        message="Item excluído"
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return;
          fecharSnackExclusao();
        }}
        action={(
          <Button color="inherit" size="small" onClick={desfazerExclusao} sx={{ fontWeight: 800 }}>
            Desfazer
          </Button>
        )}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      />
    </Tela>
  );
}
