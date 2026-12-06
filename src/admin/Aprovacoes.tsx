import { Box, Button, Chip, Skeleton, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { c } from '../theme';
import { admBlobFoto, type FotoAdm, type PostagemAdm, type SolicitacaoAdm, type StatusModeracao } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, SeloStatus, useConfirmar, Vazio } from './comum';
import { useAdmAcao, useAdmGet } from './dados';
import { dataHora, preco, resumirDados, rotuloTipoSolicitacao, tamanhoArquivo } from './formatar';

type Sub = 'postagens' | 'fotos' | 'solicitacoes';

function useModerar(tipo: Sub) {
  return useAdmAcao<{ ids: (string | number)[]; status: StatusModeracao; motivo?: string }>(
    'POST', () => `/api/admin/${tipo}/status`, (v) => ({ ids: v.ids, status: v.status, ...(v.motivo ? { motivo: v.motivo } : {}) }),
    (v) => (v.status === 'aprovada' ? 'Aprovado.' : 'Rejeitado.'),
  );
}

function Botoes({ status, aprovar, rejeitar, desabilitar }: { status: string; aprovar: () => void; rejeitar: () => void; desabilitar?: boolean }) {
  return (
    <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
      {status !== 'aprovada' && <Button size="small" variant="contained" color="success" disabled={desabilitar} onClick={aprovar}>Aprovar</Button>}
      {status !== 'rejeitada' && <Button size="small" variant="outlined" color="error" disabled={desabilitar} onClick={rejeitar}>Rejeitar</Button>}
    </Stack>
  );
}

/** Foto de moderação: o endpoint exige autorização, então baixa como blob e mostra um preview. */
export function FotoPreview({ id, tamanho = 120 }: { id: string; tamanho?: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    let obj: string | null = null;
    admBlobFoto(id, ac.signal).then((b) => { obj = URL.createObjectURL(b); setUrl(obj); }).catch(() => { if (!ac.signal.aborted) setFalhou(true); });
    return () => { ac.abort(); if (obj) URL.revokeObjectURL(obj); };
  }, [id]);
  const caixa = { width: tamanho, height: tamanho, borderRadius: '12px', flex: 'none', overflow: 'hidden', background: c.azulClaro, display: 'grid', placeItems: 'center' } as const;
  if (falhou) return <Box sx={caixa}><Typography sx={{ fontSize: 12, color: c.cinza, textAlign: 'center', p: 1 }}>Foto indisponível</Typography></Box>;
  if (!url) return <Skeleton variant="rounded" animation="wave" width={tamanho} height={tamanho} sx={{ borderRadius: '12px', flex: 'none' }} data-testid="foto-carregando" />;
  return <Box component="img" src={url} alt="Foto enviada para moderação" sx={{ ...caixa, objectFit: 'cover' }} />;
}

function Postagens({ status }: { status: StatusModeracao }) {
  const q = useAdmGet<{ itens: PostagemAdm[] }>('postagens', '/api/admin/postagens', { status });
  const moderar = useModerar('postagens');
  const { pedir, dialogo } = useConfirmar();
  if (q.isPending) return <EsqueletoLista altura={150} />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  if (!q.data.itens.length) return <Vazio texto="Nenhuma postagem aqui. 🎉" />;
  return (
    <Stack spacing={1.25}>
      {q.data.itens.map((p) => (
        <Cartao key={p.id}>
          <Stack direction="row" spacing={1.5}>
            {p.fotoId ? <FotoPreview id={p.fotoId} tamanho={96} /> : null}
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{p.nome}</Typography>
                <SeloStatus status={p.status} />
              </Stack>
              <Typography sx={{ fontWeight: 800, color: c.verde }}>{preco(p.preco)}{p.precoDe ? <Typography component="span" sx={{ color: c.cinza, fontSize: 13, ml: 1, textDecoration: 'line-through' }}>{preco(p.precoDe)}</Typography> : null}{p.unidade ? ` · ${p.unidade}` : ''}</Typography>
              <Typography sx={{ fontSize: 13, color: c.cinza }}>{p.mercadoNome ?? p.mercadoId ?? 'Loja não informada'} · {p.categoria}{p.marca ? ` · ${p.marca}` : ''}</Typography>
              <Typography sx={{ fontSize: 12.5, color: c.cinza }}>
                {p.anonima ? 'Anônima · ' : ''}{p.autorNome ?? p.autorEmail ?? 'autor desconhecido'} · {dataHora(p.criadoEm)}{p.distanciaM != null ? ` · a ${Math.round(p.distanciaM)} m da loja` : ''}
              </Typography>
              {p.motivoRejeicao && <Typography sx={{ fontSize: 12.5, color: c.vermelho }}>Motivo: {p.motivoRejeicao}</Typography>}
            </Box>
          </Stack>
          <Botoes
            status={p.status} desabilitar={moderar.isPending}
            aprovar={() => moderar.mutate({ ids: [p.id], status: 'aprovada' })}
            rejeitar={() => pedir({ titulo: 'Rejeitar postagem?', texto: `“${p.nome}” não vai aparecer no app.`, confirmar: 'Rejeitar', perigo: true, motivo: true, acao: (motivo) => moderar.mutateAsync({ ids: [p.id], status: 'rejeitada', ...(motivo ? { motivo } : {}) }) })}
          />
        </Cartao>
      ))}
      {dialogo}
    </Stack>
  );
}

function Fotos({ status }: { status: StatusModeracao }) {
  const q = useAdmGet<{ itens: FotoAdm[] }>('fotos', '/api/admin/fotos', { status });
  const moderar = useModerar('fotos');
  const { pedir, dialogo } = useConfirmar();
  if (q.isPending) return <EsqueletoLista altura={180} />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  if (!q.data.itens.length) return <Vazio texto="Nenhuma foto aqui." />;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 1.25 }}>
      {q.data.itens.map((f) => (
        <Cartao key={f.id}>
          <Stack direction="row" spacing={1.5}>
            <FotoPreview id={f.id} tamanho={120} />
            <Box sx={{ minWidth: 0 }}>
              <SeloStatus status={f.status} />
              <Typography sx={{ fontWeight: 700, mt: 0.5 }}>{f.tipo}{f.alvoTipo ? ` · ${f.alvoTipo}` : ''}</Typography>
              <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{tamanhoArquivo(f.bytes)} · {dataHora(f.criadoEm)}</Typography>
              {f.alvoId && <Typography sx={{ fontSize: 12.5, color: c.cinza, overflowWrap: 'anywhere' }}>{f.alvoId}</Typography>}
            </Box>
          </Stack>
          <Botoes
            status={f.status} desabilitar={moderar.isPending}
            aprovar={() => moderar.mutate({ ids: [f.id], status: 'aprovada' })}
            rejeitar={() => pedir({ titulo: 'Rejeitar foto?', texto: 'A foto não vai aparecer no app.', confirmar: 'Rejeitar', perigo: true, motivo: true, acao: (motivo) => moderar.mutateAsync({ ids: [f.id], status: 'rejeitada', ...(motivo ? { motivo } : {}) }) })}
          />
        </Cartao>
      ))}
      {dialogo}
    </Box>
  );
}

const TIPOS = [['', 'Todos'], ['sou-lojista', 'Sou lojista'], ['contato', 'Contato'], ['verificacao', 'Verificação'], ['local', 'Local']] as const;

function Solicitacoes({ status }: { status: StatusModeracao }) {
  const [tipo, setTipo] = useState<string>('');
  const q = useAdmGet<{ itens: SolicitacaoAdm[] }>('solicitacoes', '/api/admin/solicitacoes', { status, tipo });
  const moderar = useModerar('solicitacoes');
  const { pedir, dialogo } = useConfirmar();
  return (
    <Stack spacing={1.25}>
      <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.5 }}>
        {TIPOS.map(([v, r]) => <Chip key={v} label={r} clickable color={tipo === v ? 'primary' : 'default'} onClick={() => setTipo(v)} />)}
      </Stack>
      {q.isPending ? <EsqueletoLista altura={120} /> : q.isError ? <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} /> : !q.data.itens.length ? <Vazio texto="Nenhum pedido aqui." /> : q.data.itens.map((s) => (
        <Cartao key={s.id}>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 800 }}>{rotuloTipoSolicitacao(s.tipo)}</Typography>
            <SeloStatus status={s.status} />
          </Stack>
          <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{dataHora(s.criadoEm)}{s.mercadoId ? ` · loja ${s.mercadoId}` : ''}</Typography>
          {s.fotoId && <Box sx={{ mt: 1 }}><FotoPreview id={s.fotoId} tamanho={110} /></Box>}
          <Box sx={{ mt: 0.75 }}>
            {resumirDados(s.dados).map(([k, v]) => (
              <Typography key={k} sx={{ fontSize: 13.5, overflowWrap: 'anywhere' }}><b>{k}:</b> {v}</Typography>
            ))}
          </Box>
          {s.observacaoAdmin && <Typography sx={{ fontSize: 12.5, color: c.vermelho }}>Observação: {s.observacaoAdmin}</Typography>}
          <Botoes
            status={s.status} desabilitar={moderar.isPending}
            aprovar={() => moderar.mutate({ ids: [s.id], status: 'aprovada' })}
            rejeitar={() => pedir({ titulo: 'Rejeitar pedido?', texto: `Pedido de ${rotuloTipoSolicitacao(s.tipo).toLowerCase()} será marcado como rejeitado.`, confirmar: 'Rejeitar', perigo: true, motivo: true, acao: (motivo) => moderar.mutateAsync({ ids: [s.id], status: 'rejeitada', ...(motivo ? { motivo } : {}) }) })}
          />
        </Cartao>
      ))}
      {dialogo}
    </Stack>
  );
}

export function Aprovacoes() {
  const [sub, setSub] = useState<Sub>('postagens');
  const [status, setStatus] = useState<StatusModeracao>('pendente');
  return (
    <Stack spacing={1.5}>
      <Tabs value={sub} onChange={(_, v: Sub) => setSub(v)} variant="fullWidth" aria-label="Tipo de aprovação">
        <Tab value="postagens" label="Postagens" />
        <Tab value="fotos" label="Fotos" />
        <Tab value="solicitacoes" label="Pedidos" />
      </Tabs>
      <Stack direction="row" spacing={0.75}>
        {(['pendente', 'aprovada', 'rejeitada'] as const).map((s) => (
          <Chip key={s} label={s === 'pendente' ? 'Pendentes' : s === 'aprovada' ? 'Aprovadas' : 'Rejeitadas'} clickable color={status === s ? 'primary' : 'default'} onClick={() => setStatus(s)} />
        ))}
      </Stack>
      {sub === 'postagens' && <Postagens status={status} />}
      {sub === 'fotos' && <Fotos status={status} />}
      {sub === 'solicitacoes' && <Solicitacoes status={status} />}
    </Stack>
  );
}
