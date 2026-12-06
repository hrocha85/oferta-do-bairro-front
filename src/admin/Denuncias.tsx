import { Box, Button, Chip, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { c } from '../theme';
import type { ComentarioAdm, Pagina, ReporteAdm, StatusModeracao } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, Paginacao, SeloStatus, TAMANHO_PAGINA, useConfirmar, Vazio } from './comum';
import { useAdmAcao, useAdmGet } from './dados';
import { dataHora, NOME_MOTIVO_REPORTE, preco } from './formatar';

const STATUS: { v: StatusModeracao; r: string }[] = [{ v: 'pendente', r: 'Pendentes' }, { v: 'aprovada', r: 'Resolvidas' }, { v: 'rejeitada', r: 'Descartadas' }];

function Reportes({ status }: { status: StatusModeracao }) {
  const [pagina, setPagina] = useState(0);
  useEffect(() => setPagina(0), [status]);
  const q = useAdmGet<Pagina<ReporteAdm>>('reportes', '/api/admin/reportes', { status, limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  const moderar = useAdmAcao<{ id: number; status: StatusModeracao }>('POST', () => '/api/admin/reportes/status', (v) => ({ ids: [v.id], status: v.status }), (v) => (v.status === 'aprovada' ? 'Aviso marcado como resolvido.' : 'Aviso descartado.'));
  const { pedir, dialogo } = useConfirmar();
  if (q.isPending) return <EsqueletoLista altura={120} />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  if (!q.data.itens.length) return <Vazio texto="Nenhum aviso aqui." />;
  return (
    <Stack spacing={1.25}>
      {q.data.itens.map((r) => (
        <Cartao key={r.id}>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{r.ofertaNome ?? r.ofertaId}</Typography>
            <SeloStatus status={r.status} />
          </Stack>
          <Typography sx={{ fontSize: 13.5 }}><b>{NOME_MOTIVO_REPORTE[r.motivo] ?? r.motivo}</b>{r.precoVisto ? ` · preço visto: R$ ${r.precoVisto}` : ''}{r.ofertaPreco != null ? ` · no app: ${preco(r.ofertaPreco)}` : ''}</Typography>
          {r.texto && <Typography sx={{ fontSize: 13.5, overflowWrap: 'anywhere' }}>“{r.texto}”</Typography>}
          <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{r.usuarioNome ?? r.usuarioEmail} · {dataHora(r.criadoEm)}</Typography>
          {r.status === 'pendente' && (
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" variant="contained" color="success" disabled={moderar.isPending} onClick={() => moderar.mutate({ id: r.id, status: 'aprovada' })}>Resolvido</Button>
              <Button size="small" variant="outlined" color="error" disabled={moderar.isPending}
                onClick={() => pedir({ titulo: 'Descartar aviso?', texto: 'O aviso some da fila sem ação sobre a oferta.', confirmar: 'Descartar', perigo: true, acao: () => moderar.mutateAsync({ id: r.id, status: 'rejeitada' }) })}>Descartar</Button>
            </Stack>
          )}
        </Cartao>
      ))}
      <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
      {dialogo}
    </Stack>
  );
}

function Comentarios({ status }: { status: StatusModeracao }) {
  const [pagina, setPagina] = useState(0);
  useEffect(() => setPagina(0), [status]);
  const q = useAdmGet<Pagina<ComentarioAdm>>('comentarios', '/api/admin/comentarios', { status, limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  const moderar = useAdmAcao<{ id: string; status: StatusModeracao }>('POST', () => '/api/admin/comentarios/status', (v) => ({ ids: [v.id], status: v.status }), (v) => (v.status === 'aprovada' ? 'Comentário aprovado.' : 'Comentário removido do app.'));
  const { pedir, dialogo } = useConfirmar();
  if (q.isPending) return <EsqueletoLista altura={110} />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  if (!q.data.itens.length) return <Vazio texto="Nenhum comentário aqui." />;
  return (
    <Stack spacing={1.25}>
      {q.data.itens.map((m) => (
        <Cartao key={m.id}>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Typography sx={{ fontSize: 13, color: c.cinza, overflowWrap: 'anywhere' }}>em {m.ofertaNome ?? m.ofertaId}</Typography>
            <SeloStatus status={m.status} />
          </Stack>
          <Typography sx={{ overflowWrap: 'anywhere', my: 0.5 }}>“{m.texto}”</Typography>
          <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{m.usuarioNome ?? m.usuarioEmail} · {dataHora(m.criadoEm)}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            {m.status !== 'aprovada' && <Button size="small" variant="contained" color="success" disabled={moderar.isPending} onClick={() => moderar.mutate({ id: m.id, status: 'aprovada' })}>Aprovar</Button>}
            {m.status !== 'rejeitada' && (
              <Button size="small" variant="outlined" color="error" disabled={moderar.isPending}
                onClick={() => pedir({ titulo: 'Remover comentário?', texto: 'O comentário deixa de aparecer no app.', confirmar: 'Remover', perigo: true, acao: () => moderar.mutateAsync({ id: m.id, status: 'rejeitada' }) })}>Remover</Button>
            )}
          </Stack>
        </Cartao>
      ))}
      <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
      {dialogo}
    </Stack>
  );
}

export function Denuncias() {
  const [sub, setSub] = useState<'reportes' | 'comentarios'>('reportes');
  const [status, setStatus] = useState<StatusModeracao>('pendente');
  return (
    <Stack spacing={1.5}>
      <Tabs value={sub} onChange={(_, v: 'reportes' | 'comentarios') => setSub(v)} variant="fullWidth" aria-label="Denúncias ou comentários">
        <Tab value="reportes" label="Avisos de oferta" />
        <Tab value="comentarios" label="Comentários" />
      </Tabs>
      <Box><Stack direction="row" spacing={0.75}>{STATUS.map((s) => <Chip key={s.v} label={s.r} clickable color={status === s.v ? 'primary' : 'default'} onClick={() => setStatus(s.v)} />)}</Stack></Box>
      {sub === 'reportes' ? <Reportes status={status} /> : <Comentarios status={status} />}
    </Stack>
  );
}
