import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import { c } from '../theme';
import type { Resumo as ResumoT } from './adminApi';
import { Cartao, ErroBloco, EsqueletoResumo, Titulo } from './comum';
import { useAdmGet } from './dados';
import { dataHora, NOME_NIVEL, rotuloTipoSolicitacao } from './formatar';

function Numero({ rotulo, valor, detalhe, destaque, aoClicar }: { rotulo: string; valor: number; detalhe?: string; destaque?: boolean; aoClicar?: () => void }) {
  const corpo = (
    <>
      <Typography sx={{ fontSize: 13, color: c.cinza, fontWeight: 700 }}>{rotulo}</Typography>
      <Typography sx={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1, color: destaque && valor > 0 ? c.laranjaTexto : c.navy }}>{valor.toLocaleString('pt-BR')}</Typography>
      {detalhe && <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{detalhe}</Typography>}
    </>
  );
  return aoClicar ? (
    <Cartao sx={{ p: 0 }}><ButtonBase onClick={aoClicar} sx={{ display: 'block', textAlign: 'left', width: '100%', p: 1.5, borderRadius: '14px', fontFamily: 'inherit' }}>{corpo}</ButtonBase></Cartao>
  ) : <Cartao>{corpo}</Cartao>;
}

export function Resumo({ irPara }: { irPara: (aba: string, filtro?: string) => void }) {
  const q = useAdmGet<ResumoT>('resumo', '/api/admin/resumo');
  if (q.isPending) return <EsqueletoResumo />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  const r = q.data;
  const pend = r.pendentes;
  const aprovar = pend.postagens + pend.fotos + pend.solicitacoes;
  const denuncias = pend.reportes + pend.comentarios;
  return (
    <Stack spacing={2}>
      <Box>
        <Titulo>Precisa de você</Titulo>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.25 }}>
          <Numero rotulo="Para aprovar" valor={aprovar} detalhe={`postagens ${pend.postagens} · fotos ${pend.fotos} · pedidos ${pend.solicitacoes}`} destaque aoClicar={() => irPara('aprovacoes')} />
          <Numero rotulo="Denúncias e comentários" valor={denuncias} detalhe={`avisos ${pend.reportes} · comentários ${pend.comentarios}`} destaque aoClicar={() => irPara('denuncias')} />
          <Numero rotulo="Ofertas pendentes" valor={r.ofertas.pendentes} detalhe={`${r.ofertas.rejeitadas} escondidas`} destaque aoClicar={() => irPara('ofertas')} />
          <Numero rotulo="Lojas sem horário" valor={r.lojas.semHorario} detalhe={`${r.lojas.semCoordenada} sem coordenada`} destaque aoClicar={() => irPara('lojas', 'sem-horario')} />
        </Box>
        {Object.keys(pend.solicitacoesPorTipo).length > 0 && (
          <Typography sx={{ fontSize: 13, color: c.cinza, mt: 0.75 }}>
            Pedidos: {Object.entries(pend.solicitacoesPorTipo).map(([t, n]) => `${rotuloTipoSolicitacao(t)} (${n})`).join(' · ')}
          </Typography>
        )}
      </Box>

      <Box>
        <Titulo>O app em números</Titulo>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.25 }}>
          <Numero rotulo="Ofertas vigentes" valor={r.ofertas.vigentes} detalhe={`${r.ofertas.total} no total`} aoClicar={() => irPara('ofertas')} />
          <Numero rotulo="Lojas ativas" valor={r.lojas.ativas} detalhe={`${r.lojas.total} cadastradas`} aoClicar={() => irPara('lojas')} />
          <Numero rotulo="Usuários" valor={r.usuarios.total} detalhe={`${r.usuarios.novos7d} novos em 7 dias${r.usuarios.bloqueados ? ` · ${r.usuarios.bloqueados} bloqueados` : ''}`} aoClicar={() => irPara('usuarios')} />
          <Numero rotulo="Joinhas" valor={r.joinhas.total} detalhe={`${r.joinhas.ultimas24h} nas últimas 24 h · ${r.joinhas.deUsuariosLogados} de logados`} />
        </Box>
        <Typography sx={{ fontSize: 13, color: c.cinza, mt: 0.75 }}>
          Por nível: {Object.entries(r.usuarios.porNivel).filter(([, n]) => n > 0).map(([k, n]) => `${NOME_NIVEL[k] ?? k} ${n}`).join(' · ') || 'nenhum usuário ainda'}
        </Typography>
      </Box>

      <Box>
        <Titulo extra={<Button size="small" onClick={() => irPara('importacoes')}>Ver todas</Button>}>Últimas importações</Titulo>
        <Cartao>
          {r.ultimasImportacoes.length === 0 ? <Typography sx={{ color: c.cinza }}>Nenhuma importação ainda.</Typography> : (
            <Stack divider={<Box sx={{ borderTop: `1px solid ${c.borda}` }} />} spacing={1}>
              {r.ultimasImportacoes.map((i) => (
                <Box key={i.id}>
                  <Typography sx={{ fontWeight: 700 }}>Pacote {i.referencia}</Typography>
                  <Typography sx={{ fontSize: 13, color: c.cinza }}>{dataHora(i.recebidoEm)} · {i.ofertasRecebidas} ofertas ({i.novas} novas, {i.atualizadas} atualizadas)</Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Cartao>
      </Box>
    </Stack>
  );
}
