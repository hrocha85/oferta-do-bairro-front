import { Box, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { c } from '../theme';
import type { ImportacaoAdm, Pagina } from './adminApi';
import { Cartao, ErroBloco, EsqueletoLista, Paginacao, TAMANHO_PAGINA, Vazio } from './comum';
import { useAdmGet } from './dados';
import { dataHora } from './formatar';

type ListaImportacoes = Pagina<ImportacaoAdm> & { ofertasRecebidas: number; ofertasNovas: number; ultima: string | null };

export function Importacoes() {
  const [pagina, setPagina] = useState(0);
  const q = useAdmGet<ListaImportacoes>('importacoes', '/api/admin/importacoes', { limit: TAMANHO_PAGINA, offset: pagina * TAMANHO_PAGINA }, { manter: true });
  if (q.isPending) return <EsqueletoLista altura={130} />;
  if (q.isError) return <ErroBloco erro={q.error} aoTentar={() => void q.refetch()} />;
  if (!q.data.itens.length) return <Vazio texto="Nenhuma importação ainda." />;
  return (
    <Stack spacing={1.25}>
      <Typography sx={{ fontSize: 13.5, color: c.cinza }}>
        {q.data.total} importações · {q.data.ofertasRecebidas.toLocaleString('pt-BR')} ofertas recebidas · última em {dataHora(q.data.ultima)}
      </Typography>
      {q.data.itens.map((i) => (
        <Cartao key={i.id}>
          <Typography sx={{ fontWeight: 800 }}>Pacote {i.referencia} <Typography component="span" sx={{ color: c.cinza, fontWeight: 400, fontSize: 13 }}>· {i.origem}</Typography></Typography>
          {i.descricao && <Typography sx={{ fontSize: 13, color: c.cinza, overflowWrap: 'anywhere' }}>{i.descricao}</Typography>}
          <Typography sx={{ fontSize: 12.5, color: c.cinza }}>Recebido em {dataHora(i.recebidoEm)}{i.coletadoEm ? ` · coletado em ${dataHora(i.coletadoEm)}` : ''}</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1 }}>
            {([['Lojas', i.lojasRecebidas], ['Ofertas', i.ofertasRecebidas], ['Novas', i.novas], ['Atualizadas', i.atualizadas], ['Sem mudança', i.semMudanca], ['Ignoradas', i.ignoradas]] as const).map(([r, v]) => (
              <Box key={r}><Typography sx={{ fontSize: 12, color: c.cinza }}>{r}</Typography><Typography sx={{ fontWeight: 800, color: c.navy }}>{v.toLocaleString('pt-BR')}</Typography></Box>
            ))}
          </Box>
          <Typography sx={{ fontSize: 12.5, color: c.cinza, mt: 0.75 }}>{i.aprovadasAuto} aprovadas automaticamente · {i.ofertasNaColeta} ofertas ligadas a esta coleta</Typography>
        </Cartao>
      ))}
      <Paginacao total={q.data.total} pagina={pagina} aoMudar={setPagina} carregando={q.isFetching} />
    </Stack>
  );
}
