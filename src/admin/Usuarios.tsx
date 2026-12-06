import { Avatar, Box, Chip, MenuItem, Select, Stack, TextField, Typography, Button } from '@mui/material';
import { useEffect, useState } from 'react';
import { c } from '../theme';
import { NIVEIS, type NivelAdmin, type Pagina, type UsuarioAdm } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, Paginacao, TAMANHO_PAGINA, useConfirmar, Vazio } from './comum';
import { useAdmAcao, useAdmGet } from './dados';
import { dataHora, NOME_NIVEL } from './formatar';

export function Usuarios({ meuEmail }: { meuEmail?: string }) {
  const [nivel, setNivel] = useState<string>('');
  const [bloq, setBloq] = useState<'' | 'true'>('');
  const [pagina, setPagina] = useState(0);
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  useEffect(() => { const t = setTimeout(() => setBusca(texto.trim()), 350); return () => clearTimeout(t); }, [texto]);
  useEffect(() => setPagina(0), [nivel, bloq, busca]);
  const q = useAdmGet<Pagina<UsuarioAdm>>('usuarios', '/api/admin/usuarios', { q: busca, nivel, bloqueado: bloq, limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  const alterar = useAdmAcao<{ id: string; nivel?: NivelAdmin; bloqueado?: boolean; motivo?: string; rotulo: string }>(
    'PATCH', (v) => `/api/admin/usuarios/${v.id}`, (v) => ({ ...(v.nivel ? { nivel: v.nivel } : {}), ...(v.bloqueado !== undefined ? { bloqueado: v.bloqueado } : {}), ...(v.motivo ? { motivo: v.motivo } : {}) }), (v) => v.rotulo,
  );
  const { pedir, dialogo } = useConfirmar();

  const mudarNivel = (u: UsuarioAdm, novo: NivelAdmin) => {
    if (novo === u.nivel) return;
    const rebaixa = u.nivel === 'admin';
    pedir({
      titulo: 'Mudar nível?', texto: `${u.nome ?? u.email}: ${NOME_NIVEL[u.nivel]} → ${NOME_NIVEL[novo]}.${novo === 'admin' ? ' Administradores têm acesso total ao painel.' : ''}${rebaixa ? ' Ele perde o acesso ao painel.' : ''}`,
      confirmar: 'Mudar nível', perigo: novo === 'admin' || rebaixa, acao: () => alterar.mutateAsync({ id: u.id, nivel: novo, rotulo: `Nível de ${u.nome ?? u.email} agora é ${NOME_NIVEL[novo]}.` }),
    });
  };

  return (
    <Stack spacing={1.25}>
      <TextField size="small" type="search" placeholder="Buscar por nome ou e-mail…" value={texto} onChange={(e) => setTexto(e.target.value)} fullWidth />
      <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.5 }}>
        <Chip label="Todos" clickable color={nivel === '' && !bloq ? 'primary' : 'default'} onClick={() => { setNivel(''); setBloq(''); }} />
        {NIVEIS.map((n) => <Chip key={n} label={NOME_NIVEL[n]} clickable color={nivel === n ? 'primary' : 'default'} onClick={() => setNivel(nivel === n ? '' : n)} />)}
        <Chip label="Bloqueados" clickable color={bloq ? 'error' : 'default'} onClick={() => setBloq(bloq ? '' : 'true')} />
      </Stack>
      {q.isPending ? <EsqueletoLista altura={104} /> : q.isError ? <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} /> : !q.data.itens.length ? <Vazio texto="Nenhum usuário encontrado." /> : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 1.25, opacity: q.isPlaceholderData ? 0.6 : 1 }}>
            {q.data.itens.map((u) => {
              const eu = !!meuEmail && u.email.toLowerCase() === meuEmail.toLowerCase();
              return (
                <Cartao key={u.id}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <Avatar src={u.foto ?? undefined} slotProps={{ img: { referrerPolicy: 'no-referrer' } }} alt="">{(u.nome ?? u.email).slice(0, 1).toUpperCase()}</Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{u.nome ?? 'Sem nome'}{eu ? ' (você)' : ''}</Typography>
                      <Typography sx={{ fontSize: 13, color: c.cinza, overflowWrap: 'anywhere' }}>{u.email}</Typography>
                    </Box>
                    {u.bloqueado && <Box component="span" sx={{ px: 1, py: '2px', borderRadius: '10px', border: `1.5px solid ${c.vermelho}`, color: c.vermelho, fontSize: 12, fontWeight: 800 }}>Bloqueado</Box>}
                  </Stack>
                  <Typography sx={{ fontSize: 12.5, color: c.cinza, mt: 0.75 }}>
                    {u.pontos} pontos · {u.postagens} postagens · {u.joinhas} joinhas · entrou em {dataHora(u.criadoEm)} · último login {dataHora(u.ultimoLoginEm)}
                  </Typography>
                  {u.bloqueado && u.bloqueadoMotivo && <Typography sx={{ fontSize: 12.5, color: c.vermelho }}>Motivo: {u.bloqueadoMotivo}</Typography>}
                  <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center' }}>
                    <Select size="small" value={u.nivel} disabled={eu || alterar.isPending} onChange={(e) => mudarNivel(u, e.target.value as NivelAdmin)} inputProps={{ 'aria-label': `Nível de ${u.email}` }} sx={{ minWidth: 150 }}>
                      {NIVEIS.map((n) => <MenuItem key={n} value={n}>{NOME_NIVEL[n]}</MenuItem>)}
                    </Select>
                    {u.bloqueado ? (
                      <Button size="small" variant="outlined" disabled={alterar.isPending} onClick={() => alterar.mutate({ id: u.id, bloqueado: false, rotulo: `${u.nome ?? u.email} foi desbloqueado.` })}>Desbloquear</Button>
                    ) : (
                      <Button size="small" variant="outlined" color="error" disabled={eu || alterar.isPending}
                        onClick={() => pedir({ titulo: 'Bloquear usuário?', texto: `${u.nome ?? u.email} é desconectado na hora e não consegue mais entrar.`, confirmar: 'Bloquear', perigo: true, motivo: true, acao: (motivo) => alterar.mutateAsync({ id: u.id, bloqueado: true, ...(motivo ? { motivo } : {}), rotulo: `${u.nome ?? u.email} foi bloqueado.` }) })}>
                        Bloquear
                      </Button>
                    )}
                  </Stack>
                </Cartao>
              );
            })}
          </Box>
          <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
        </>
      )}
      {dialogo}
    </Stack>
  );
}
