import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { c } from '../theme';
import type { ListaOfertas, OfertaAdm, StatusModeracao } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, Paginacao, SeloStatus, TAMANHO_PAGINA, useConfirmar, Vazio } from './comum';
import { useAdmAcao, useAdmGet } from './dados';
import { dataCurta, dataIsoValida, parsePreco, preco } from './formatar';

function useBusca(inicial = '') {
  const [texto, setTexto] = useState(inicial);
  const [q, setQ] = useState(inicial);
  useEffect(() => { const t = setTimeout(() => setQ(texto.trim()), 350); return () => clearTimeout(t); }, [texto]);
  return { texto, setTexto, q };
}

function EditarOferta({ oferta, aoFechar }: { oferta: OfertaAdm | null; aoFechar: () => void }) {
  const [p, setP] = useState('');
  const [pDe, setPDe] = useState('');
  const [validade, setValidade] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => {
    if (!oferta) return;
    setP(String(oferta.preco).replace('.', ',')); setPDe(oferta.precoDe != null ? String(oferta.precoDe).replace('.', ',') : ''); setValidade(oferta.validadeFim ?? ''); setErro('');
  }, [oferta]);
  const salvar = useAdmAcao<{ id: string; corpo: Record<string, unknown> }>('PATCH', (v) => `/api/admin/ofertas/${encodeURIComponent(v.id)}`, (v) => v.corpo, 'Oferta atualizada.');
  const enviar = () => {
    if (!oferta) return;
    const novo = parsePreco(p);
    if (novo === null) return setErro('Informe um preço válido (ex.: 12,90).');
    const de = pDe.trim() ? parsePreco(pDe) : null;
    if (pDe.trim() && de === null) return setErro('Preço “de” inválido.');
    if (validade.trim() && !dataIsoValida(validade.trim())) return setErro('Validade no formato AAAA-MM-DD.');
    salvar.mutate({ id: oferta.id, corpo: { preco: novo, precoDe: de, validadeFim: validade.trim() || null } }, { onSuccess: aoFechar });
  };
  return (
    <Dialog open={!!oferta} onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 800 }}>Editar oferta</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 14, mb: 1.5, overflowWrap: 'anywhere' }}>{oferta?.nome}</Typography>
        <Stack spacing={1.5}>
          <TextField label="Preço" value={p} onChange={(e) => setP(e.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }} />
          <TextField label="Preço “de” (opcional)" value={pDe} onChange={(e) => setPDe(e.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }} />
          <TextField label="Vale até (AAAA-MM-DD)" value={validade} onChange={(e) => setValidade(e.target.value)} />
          {erro && <Typography sx={{ color: c.vermelho, fontSize: 13.5 }}>{erro}</Typography>}
          <Typography sx={{ fontSize: 12.5, color: c.cinza }}>Uma nova importação com outro preço pode sobrescrever esta edição.</Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={aoFechar}>Cancelar</Button>
        <Button variant="contained" onClick={enviar} disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
      </DialogActions>
    </Dialog>
  );
}

const STATUS: { v: StatusModeracao | ''; r: string }[] = [{ v: '', r: 'Todas' }, { v: 'pendente', r: 'Pendentes' }, { v: 'aprovada', r: 'Aprovadas' }, { v: 'rejeitada', r: 'Escondidas' }];

export function Ofertas() {
  const [status, setStatus] = useState<StatusModeracao | ''>('');
  const [vig, setVig] = useState<'' | 'vigentes' | 'vencidas'>('');
  const [pagina, setPagina] = useState(0);
  const { texto, setTexto, q: busca } = useBusca();
  useEffect(() => setPagina(0), [status, vig, busca]);
  const q = useAdmGet<ListaOfertas>('ofertas', '/api/admin/ofertas', { status, vigencia: vig, q: busca, limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  const alterar = useAdmAcao<{ id: string; status: StatusModeracao; motivo?: string }>('POST', () => '/api/admin/ofertas/status', (v) => ({ ids: [v.id], status: v.status, ...(v.motivo ? { motivo: v.motivo } : {}) }), (v) => (v.status === 'aprovada' ? 'Oferta aprovada.' : v.status === 'rejeitada' ? 'Oferta escondida.' : 'Oferta voltou para pendente.'));
  const { pedir, dialogo } = useConfirmar();
  const [editando, setEditando] = useState<OfertaAdm | null>(null);

  return (
    <Stack spacing={1.25}>
      <TextField size="small" type="search" placeholder="Buscar oferta, marca ou loja…" value={texto} onChange={(e) => setTexto(e.target.value)} fullWidth />
      <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.5 }}>
        {STATUS.map((s) => <Chip key={s.v} label={s.r} clickable color={status === s.v ? 'primary' : 'default'} onClick={() => setStatus(s.v)} />)}
        <Chip label="Vigentes" clickable color={vig === 'vigentes' ? 'secondary' : 'default'} onClick={() => setVig(vig === 'vigentes' ? '' : 'vigentes')} />
        <Chip label="Vencidas" clickable color={vig === 'vencidas' ? 'secondary' : 'default'} onClick={() => setVig(vig === 'vencidas' ? '' : 'vencidas')} />
      </Stack>
      {q.isPending ? <EsqueletoLista altura={110} /> : q.isError ? <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} /> : !q.data.itens.length ? <Vazio texto="Nenhuma oferta encontrada." /> : (
        <>
          <Typography sx={{ fontSize: 13, color: c.cinza }}>
            {q.data.total.toLocaleString('pt-BR')} ofertas · {q.data.porStatus.aprovada ?? 0} aprovadas · {q.data.porStatus.pendente ?? 0} pendentes · {q.data.porStatus.rejeitada ?? 0} escondidas
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.25, opacity: q.isPlaceholderData ? 0.6 : 1 }}>
            {q.data.itens.map((o) => (
              <Cartao key={o.id}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere', fontSize: 14.5 }}>{o.nome}</Typography>
                  <SeloStatus status={o.status} />
                </Stack>
                <Typography sx={{ fontWeight: 800, color: c.verde }}>{preco(o.preco)}{o.precoDe ? <Typography component="span" sx={{ color: c.cinza, fontSize: 13, ml: 1, textDecoration: 'line-through' }}>{preco(o.precoDe)}</Typography> : null}</Typography>
                <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{o.origem} · {o.categoria} · {o.mercadoIds.length} loja(s) · vale até {dataCurta(o.validadeFim)}</Typography>
                {o.motivoRejeicao && <Typography sx={{ fontSize: 12.5, color: c.vermelho }}>Motivo: {o.motivoRejeicao}</Typography>}
                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                  <Button size="small" variant="outlined" onClick={() => setEditando(o)}>Editar preço</Button>
                  {o.status !== 'aprovada' && <Button size="small" variant="contained" color="success" disabled={alterar.isPending} onClick={() => alterar.mutate({ id: o.id, status: 'aprovada' })}>Aprovar</Button>}
                  {o.status !== 'rejeitada' && (
                    <Button size="small" variant="outlined" color="error" disabled={alterar.isPending}
                      onClick={() => pedir({ titulo: 'Esconder oferta?', texto: `“${o.nome}” deixa de aparecer no app. Dá para aprovar de novo depois.`, confirmar: 'Esconder', perigo: true, motivo: true, acao: (motivo) => alterar.mutateAsync({ id: o.id, status: 'rejeitada', ...(motivo ? { motivo } : {}) }) })}>
                      Esconder
                    </Button>
                  )}
                </Stack>
              </Cartao>
            ))}
          </Box>
          <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
        </>
      )}
      <EditarOferta oferta={editando} aoFechar={() => setEditando(null)} />
      {dialogo}
    </Stack>
  );
}
