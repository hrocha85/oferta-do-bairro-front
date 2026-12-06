import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { c } from '../theme';
import type { LojaAdm, Pagina } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, Paginacao, TAMANHO_PAGINA, useConfirmar, Vazio } from './comum';
import { useAdmAcao, useAdmGet } from './dados';
import { horarioValido } from './formatar';

type Estado = '' | 'ativas' | 'ocultas' | 'sem-horario' | 'sem-coordenada' | 'ficticias';
const ESTADOS: { v: Estado; r: string }[] = [
  { v: '', r: 'Todas' }, { v: 'ativas', r: 'Ativas' }, { v: 'sem-horario', r: 'Sem horário' }, { v: 'sem-coordenada', r: 'Sem coordenada' }, { v: 'ocultas', r: 'Ocultas' }, { v: 'ficticias', r: 'Demonstração' },
];

function EditarLoja({ loja, aoFechar }: { loja: LojaAdm | null; aoFechar: () => void }) {
  const [horario, setHorario] = useState('');
  const [endereco, setEndereco] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => { if (loja) { setHorario(loja.horario ?? ''); setEndereco(loja.endereco ?? ''); setErro(''); } }, [loja]);
  const salvar = useAdmAcao<{ id: string; corpo: Record<string, unknown> }>('PATCH', (v) => `/api/admin/mercados/${encodeURIComponent(v.id)}`, (v) => v.corpo, 'Loja atualizada.');
  const enviar = () => {
    if (!loja) return;
    if (!horarioValido(horario)) return setErro('Horário longo demais (máx. 500 caracteres).');
    if (endereco.trim().length < 5) return setErro('Informe o endereço completo.');
    salvar.mutate({ id: loja.id, corpo: { horario: horario.trim(), endereco: endereco.trim() } }, { onSuccess: aoFechar });
  };
  return (
    <Dialog open={!!loja} onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 800 }}>Editar loja</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontWeight: 700, mb: 1.5 }}>{loja?.nome}</Typography>
        <Stack spacing={1.5}>
          <TextField label="Horário de funcionamento" placeholder="Seg–Sáb 08:00–22:00; Dom 08:00–20:00" value={horario} onChange={(e) => setHorario(e.target.value)} multiline minRows={2} />
          <TextField label="Endereço" value={endereco} onChange={(e) => setEndereco(e.target.value)} multiline minRows={2} />
          {erro && <Typography sx={{ color: c.vermelho, fontSize: 13.5 }}>{erro}</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={aoFechar}>Cancelar</Button>
        <Button variant="contained" onClick={enviar} disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Button>
      </DialogActions>
    </Dialog>
  );
}

function SeloLoja({ ficticio, ativo }: { ficticio: boolean; ativo: boolean }) {
  const cor = ficticio ? c.cinza : ativo ? c.verde : c.vermelho;
  return <Box component="span" sx={{ flex: 'none', alignSelf: 'flex-start', px: 1, py: '2px', borderRadius: '10px', border: `1.5px solid ${cor}`, color: cor, fontSize: 12, fontWeight: 800 }}>{ficticio ? 'Demonstração' : ativo ? 'Visível' : 'Oculta'}</Box>;
}

export function Lojas({ estadoInicial = '' }: { estadoInicial?: Estado }) {
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  const [pagina, setPagina] = useState(0);
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  useEffect(() => { const t = setTimeout(() => setBusca(texto.trim()), 350); return () => clearTimeout(t); }, [texto]);
  useEffect(() => setPagina(0), [estado, busca]);
  const q = useAdmGet<Pagina<LojaAdm>>('lojas', '/api/admin/mercados', { estado, q: busca, limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  const alterar = useAdmAcao<{ id: string; ativo: boolean }>('PATCH', (v) => `/api/admin/mercados/${encodeURIComponent(v.id)}`, (v) => ({ ativo: v.ativo }), (v) => (v.ativo ? 'Loja aprovada (visível no app).' : 'Loja oculta do app.'));
  const { pedir, dialogo } = useConfirmar();
  const [editando, setEditando] = useState<LojaAdm | null>(null);

  return (
    <Stack spacing={1.25}>
      <TextField size="small" type="search" placeholder="Buscar loja, rede ou endereço…" value={texto} onChange={(e) => setTexto(e.target.value)} fullWidth />
      <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.5 }}>
        {ESTADOS.map((s) => <Chip key={s.v} label={s.r} clickable color={estado === s.v ? 'primary' : 'default'} onClick={() => setEstado(s.v)} />)}
      </Stack>
      {q.isPending ? <EsqueletoLista altura={120} /> : q.isError ? <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} /> : !q.data.itens.length ? <Vazio texto="Nenhuma loja encontrada." /> : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.25, opacity: q.isPlaceholderData ? 0.6 : 1 }}>
            {q.data.itens.map((l) => (
              <Cartao key={l.id}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{l.nome}</Typography>
                  <SeloLoja ficticio={l.ficticio} ativo={l.ativo} />
                </Stack>
                <Typography sx={{ fontSize: 13, color: c.cinza, overflowWrap: 'anywhere' }}>{l.endereco ?? 'Sem endereço'}</Typography>
                <Typography sx={{ fontSize: 13, color: l.semHorario ? c.laranjaTexto : c.grafite, fontWeight: l.semHorario ? 700 : 400 }}>
                  {l.semHorario ? 'Sem horário cadastrado' : `Horário: ${l.horario}`}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{l.ofertasAprovadas} ofertas aprovadas{l.lat == null ? ' · sem coordenada' : ''}</Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Button size="small" variant="outlined" onClick={() => setEditando(l)}>Editar</Button>
                  {!l.ficticio && !l.ativo && <Button size="small" variant="contained" color="success" disabled={alterar.isPending} onClick={() => alterar.mutate({ id: l.id, ativo: true })}>Aprovar</Button>}
                  {!l.ficticio && l.ativo && (
                    <Button size="small" variant="outlined" color="error" disabled={alterar.isPending}
                      onClick={() => pedir({ titulo: 'Ocultar loja?', texto: `“${l.nome}” e as ofertas dela deixam de aparecer no app.`, confirmar: 'Ocultar', perigo: true, acao: () => alterar.mutateAsync({ id: l.id, ativo: false }) })}>
                      Ocultar
                    </Button>
                  )}
                </Stack>
              </Cartao>
            ))}
          </Box>
          <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
        </>
      )}
      <EditarLoja loja={editando} aoFechar={() => setEditando(null)} />
      {dialogo}
    </Stack>
  );
}
