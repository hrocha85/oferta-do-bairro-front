import { Box, Button, ButtonBase, Checkbox, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tela } from '../components/Layout';
import { Art, Icon, Preco } from '../components/ui';
import { useApp } from '../data/store';
import type { ItemLista, Mercado, Oferta } from '../data/types';
import { brl, distancia, melhorOferta } from '../data/util';
import { c } from '../theme';

interface Linha { item: ItemLista; melhor?: Oferta; nota?: string }

export default function Lista() {
  const { e, set, ofertas, mercado, cat } = useApp();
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
        <ButtonBase onClick={() => l.melhor && nav(`/oferta/${l.melhor.id}`)} disabled={!l.melhor} sx={{ flex: 1, display: 'flex', gap: '10px', justifyContent: 'flex-start', textAlign: 'left', fontFamily: 'inherit', minHeight: 48, borderRadius: '8px' }}>
          {l.melhor?.arte ? <Art name={l.melhor.arte === 'communityBeans' ? 'beans' : l.melhor.arte} w={46} /> : <Box sx={{ width: 46 }} />}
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
      {m ? <Art name={m.arteSemPlaca} w={44} h={37} /> : <Box sx={{ width: 44 }} />}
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
      <Box sx={{ px: '18px', pb: 2 }}>
        <Typography variant="h1" sx={{ fontSize: 30, mt: '4px' }}>Minha lista</Typography>
        <Box component="form" onSubmit={adicionar} sx={{ display: 'flex', gap: '8px', mt: '8px' }}>
          <TextField fullWidth value={novo} onChange={(ev) => setNovo(ev.target.value)} placeholder="Ex.: leite, sabão em pó" slotProps={{ htmlInput: { 'aria-label': 'Item para comprar', enterKeyHint: 'done' } }} />
          <Button type="submit" size="compact" sx={{ width: 118, flex: 'none', minHeight: 56 }}>Adicionar</Button>
        </Box>
        <ToggleButtonGroup exclusive value={e.visaoLista} onChange={(_, v) => v && set((s) => ({ ...s, visaoLista: v }))} aria-label="Agrupar a lista"
          sx={{ display: 'flex', bgcolor: c.azulClaro, borderRadius: '16px', p: '4px', mt: '10px' }}>
          <ToggleButton value="item">Por item</ToggleButton>
          <ToggleButton value="mercado">Por mercado</ToggleButton>
        </ToggleButtonGroup>

        {!e.lista.length && (
          <Box sx={{ textAlign: 'center', mt: 3 }}><Art name="mercearia" w={96} /><Typography sx={{ fontWeight: 700 }}>Sua lista está vazia.</Typography><Typography sx={{ color: c.cinza }}>Escreva o que precisa comprar e a gente mostra onde está mais barato.</Typography></Box>
        )}
        {e.visaoLista === 'mercado'
          ? grupos.map(({ m, ls }) => <Box key={m?.id ?? '_'} sx={GRUPO}><Cabecalho m={m} ls={ls} />{ls.map((l) => <LinhaItem key={l.item.id} l={l} />)}</Box>)
          : !!linhas.length && <Box sx={GRUPO}>{linhas.map((l) => <LinhaItem key={l.item.id} l={l} mostrarMercado />)}</Box>}

        {!!e.lista.length && (
          <Box sx={{ bgcolor: c.verdeClaro, borderRadius: '16px', p: '10px 14px', mt: '10px', fontSize: 19 }}>
            <b>Total estimado: {brl(total)}</b>
            {economia > 0 && <Box sx={{ color: c.verde, fontWeight: 700, fontSize: 18 }}>Você economiza cerca de {brl(economia)}</Box>}
            <Box sx={{ fontSize: 15, color: c.grafite, mt: '2px' }}>Comparado à média de preço do bairro. Preços informativos.</Box>
          </Box>
        )}
        {e.lista.some((i) => i.feito) && <Button variant="outlined" size="compact" fullWidth sx={{ mt: '10px' }} onClick={limparFeitos}>Tirar os itens marcados</Button>}
        <Typography sx={{ fontSize: 15, color: c.cinza, mt: 1 }}>{cat.mercados.length} mercados comparados no seu bairro.</Typography>
      </Box>
    </Tela>
  );
}
