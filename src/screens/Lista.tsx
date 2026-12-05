import { Box, Button, ButtonBase, Checkbox, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Tela } from '../components/Layout';
import { Art, Icon, Preco, Selo } from '../components/ui';
import { useApp } from '../data/store';
import type { ItemLista, Mercado, Oferta } from '../data/types';
import { brl, distancia, melhorOferta } from '../data/util';
import { c } from '../theme';

interface Linha { item: ItemLista; melhor?: Oferta; nota?: string }

export default function Lista() {
  const { e, set, ofertas, mercado, cat } = useApp();
  const { requireAuth } = useAuth();
  const nav = useNavigate();
  const [novo, setNovo] = useState('');

  const linhas: Linha[] = useMemo(() => e.lista.map((item) => {
    const { melhor, candidatas } = melhorOferta(item, ofertas);
    const nota = !item.feito && candidatas.length > 1 && candidatas[1].preco - candidatas[0].preco >= 1 ? 'melhor preço do bairro' : undefined;
    return { item, melhor, nota };
  }), [e.lista, ofertas]);

  const total = linhas.reduce((s, l) => s + (l.melhor?.preco ?? 0), 0);
  const economia = linhas.reduce((s, l) => s + (l.melhor ? Math.max(0, l.melhor.mediaBairro - l.melhor.preco) : 0), 0);

  const grupos = useMemo(() => {
    const g = new Map<string, Linha[]>();
    for (const l of linhas) { const k = l.melhor?.mercadoId ?? '_'; g.set(k, [...(g.get(k) ?? []), l]); }
    return [...g.entries()].map(([k, ls]) => ({ m: mercado(k), ls })).sort((a, b) => (a.m?.distanciaM ?? 9e9) - (b.m?.distanciaM ?? 9e9));
  }, [linhas, mercado]);

  const adicionar = (ev: FormEvent) => {
    ev.preventDefault();
    const t = novo.trim(); if (!t) return;
    set((s) => ({ ...s, lista: [...s.lista, { id: Date.now().toString(36), texto: t, feito: false }] }));
    setNovo('');
  };
  const marcar = (id: string) => set((s) => ({ ...s, lista: s.lista.map((i) => (i.id === id ? { ...i, feito: !i.feito } : i)) }));
  const limparFeitos = () => set((s) => ({ ...s, lista: s.lista.filter((i) => !i.feito) }));

  const LinhaItem = ({ l, mostrarMercado }: { l: Linha; mostrarMercado?: boolean }) => {
    const m = l.melhor && mercado(l.melhor.mercadoId);
    const nota = mostrarMercado ? (m ? `${m.nomeCurto}${l.nota ? ' · ' + l.nota : ''}` : 'sem oferta por perto') : l.nota;
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', py: '6px', borderTop: `1.5px solid ${c.borda}` }}>
        <Checkbox checked={l.item.feito} onChange={() => marcar(l.item.id)} slotProps={{ input: { 'aria-label': `${l.item.feito ? 'Desmarcar' : 'Marcar'} ${l.item.texto}` } }}
          icon={<Box sx={{ width: 34, height: 34, borderRadius: '9px', border: `3px solid ${c.cinza}`, bgcolor: '#fff' }} />}
          checkedIcon={<Box sx={{ width: 34, height: 34, borderRadius: '9px', border: `3px solid ${c.verde}`, bgcolor: c.verde, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={22} /></Box>}
          sx={{ p: '7px', m: '-7px' }} />
        <ButtonBase onClick={() => l.melhor && requireAuth(() => nav(`/oferta/${l.melhor!.id}`), 'Entre para ver os detalhes desta oferta.')} disabled={!l.melhor} sx={{ flex: 1, display: 'flex', gap: '10px', justifyContent: 'flex-start', textAlign: 'left', fontFamily: 'inherit', minHeight: 48, borderRadius: '8px' }}>
          {l.melhor?.fotoUrl ? (
            <Box sx={{ position: 'relative', width: 46, height: 46, flex: 'none', borderRadius: '10px', overflow: 'hidden', bgcolor: c.azulClaro }}>
              <Box component="img" src={l.melhor.fotoUrl} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <Selo tipo={l.melhor.foto} tamanho="mini" />
            </Box>
          ) : l.melhor?.arte ? (
            <Art name={l.melhor.arte === 'communityBeans' ? 'beans' : l.melhor.arte} w={46} />
          ) : (
            <Box sx={{ width: 46, flex: 'none' }} />
          )}
          <Box sx={{ flex: 1, fontSize: 19, fontWeight: 700, ...(l.item.feito && { textDecoration: 'line-through', color: c.cinza }) }}>
            {l.item.texto}
            {nota && <Box sx={{ fontSize: 15, fontWeight: 400, color: c.cinza, textDecoration: 'none' }}>{nota}</Box>}
          </Box>
          <Preco v={l.melhor ? brl(l.melhor.preco) : '—'} size={24} sx={{ whiteSpace: 'nowrap' }} />
        </ButtonBase>
      </Box>
    );
  };

  const Cabecalho = ({ m, ls }: { m?: Mercado; ls: Linha[] }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '4px' }}>
      {m ? <Art name={m.arteSemPlaca} w={52} h={44} /> : <Box sx={{ width: 52, flex: 'none' }} />}
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 19 }}>{m ? m.nomeCurto : 'Sem oferta encontrada'}</Typography>
        <Typography sx={{ fontSize: 16, color: c.cinza }}>{m ? `${distancia(m.distanciaM)} · ` : ''}{ls.length} {ls.length === 1 ? 'item' : 'itens'}</Typography>
      </Box>
      {m && <Preco v={brl(ls.reduce((s, l) => s + (l.melhor?.preco ?? 0), 0))} size={22} color={c.grafite} />}
    </Box>
  );
  const GRUPO = { border: `2px solid ${c.borda}`, borderRadius: '18px', p: '8px 12px 4px', mt: '10px' } as const;

  return (
    <Tela>
      <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', px: { xs: '18px', md: '32px' }, py: { xs: 0, md: 3 }, pb: 5 }}>
        <Typography variant="h1" sx={{ fontSize: { xs: 28, md: 34 }, mt: '4px' }}>Minha lista</Typography>

        <Box sx={{ display: { xs: 'block', md: 'grid' }, gridTemplateColumns: { md: '1fr 360px' }, gap: { md: 4 }, alignItems: 'start', mt: '8px' }}>
          {/* Coluna 1: Adicionar itens e listagem */}
          <Box>
            <Box component="form" onSubmit={adicionar} sx={{ display: 'flex', gap: '8px' }}>
              <TextField fullWidth value={novo} onChange={(ev) => setNovo(ev.target.value)} placeholder="Ex.: leite, sabão em pó" slotProps={{ htmlInput: { 'aria-label': 'Item para comprar', enterKeyHint: 'done' } }} />
              <Button type="submit" size="compact" sx={{ width: 118, flex: 'none', minHeight: 56 }}>Adicionar</Button>
            </Box>
            <ToggleButtonGroup exclusive value={e.visaoLista} onChange={(_, v) => v && set((s) => ({ ...s, visaoLista: v }))} aria-label="Agrupar a lista"
              sx={{ display: 'flex', bgcolor: c.azulClaro, borderRadius: '16px', p: '4px', mt: '12px' }}>
              <ToggleButton value="item">Por item</ToggleButton>
              <ToggleButton value="mercado">Por mercado</ToggleButton>
            </ToggleButtonGroup>

            {!e.lista.length && (
              <Box sx={{ textAlign: 'center', mt: 4, py: 4, bgcolor: c.azulClaro, borderRadius: '18px' }}>
                <Art name="mercearia" w={96} />
                <Typography sx={{ fontWeight: 700, mt: 1 }}>Sua lista está vazia.</Typography>
                <Typography sx={{ color: c.cinza, px: 2 }}>Escreva o que precisa comprar e a gente mostra onde está mais barato.</Typography>
              </Box>
            )}
            {e.visaoLista === 'mercado'
              ? grupos.map(({ m, ls }) => <Box key={m?.id ?? '_'} sx={GRUPO}><Cabecalho m={m} ls={ls} />{ls.map((l) => <LinhaItem key={l.item.id} l={l} />)}</Box>)
              : !!linhas.length && <Box sx={GRUPO}>{linhas.map((l) => <LinhaItem key={l.item.id} l={l} mostrarMercado />)}</Box>}

            {e.lista.some((i) => i.feito) && <Button variant="outlined" size="compact" fullWidth sx={{ mt: '14px' }} onClick={limparFeitos}>Tirar os itens marcados</Button>}
          </Box>

          {/* Coluna 2 no Desktop: Resumo de economia e totalizador */}
          {!!e.lista.length && (
            <Box sx={{ position: { md: 'sticky' }, top: { md: 92 }, mt: { xs: 2, md: 0 } }}>
              <Box sx={{ bgcolor: c.verdeClaro, border: `2px solid ${c.verde}`, borderRadius: '20px', p: '16px', fontSize: 19 }}>
                <Typography sx={{ fontWeight: 800, fontSize: 24, color: c.azulNoite }}>Resumo da compra</Typography>
                <Box sx={{ mt: 1.5 }}>
                  <Typography sx={{ fontSize: 16, color: c.cinza }}>Total estimado:</Typography>
                  <Typography sx={{ fontWeight: 800, fontSize: 32, color: c.azulNoite }}>{brl(total)}</Typography>
                </Box>
                {economia > 0 && (
                  <Box sx={{ color: c.verde, fontWeight: 700, fontSize: 18, mt: 1, bgcolor: '#fff', p: '8px 12px', borderRadius: '12px' }}>
                    Economia estimada: {brl(economia)}
                  </Box>
                )}
                <Typography sx={{ fontSize: 14, color: c.cinza, mt: 1.5, lineHeight: 1.3 }}>
                  Preços informativos comparados à média de preços de {cat.mercados.length} mercados do bairro.
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Tela>
  );
}
