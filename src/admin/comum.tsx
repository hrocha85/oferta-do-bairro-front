import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Skeleton, Snackbar, Stack, TextField, Typography,
} from '@mui/material';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { c } from '../theme';
import { ErroAdmin, SemPermissao } from './adminApi';

// ---------- avisos (toast)
type Aviso = (texto: string, tipo?: 'success' | 'error') => void;
const AvisoCtx = createContext<Aviso>(() => undefined);
export const useAviso = () => useContext(AvisoCtx);

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [a, setA] = useState<{ texto: string; tipo: 'success' | 'error' } | null>(null);
  const avisar = useCallback<Aviso>((texto, tipo = 'success') => setA({ texto, tipo }), []);
  const valor = useMemo(() => avisar, [avisar]);
  return (
    <AvisoCtx.Provider value={valor}>
      {children}
      <Snackbar open={!!a} autoHideDuration={4500} onClose={() => setA(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} sx={{ bottom: { xs: 16 } }}>
        {a ? <Alert severity={a.tipo} variant="filled" onClose={() => setA(null)} sx={{ width: '100%' }}>{a.texto}</Alert> : undefined}
      </Snackbar>
    </AvisoCtx.Provider>
  );
}

export const textoDoErro = (e: unknown): string =>
  e instanceof SemPermissao ? 'Sem permissão para esta ação.' : e instanceof ErroAdmin ? e.message : e instanceof Error && e.message ? 'Não foi possível concluir. Tente de novo.' : 'Erro inesperado.';

// ---------- blocos de estado
export function Cartao({ children, sx }: { children: ReactNode; sx?: object }) {
  return <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '14px', borderColor: c.borda, background: c.paper, ...sx }}>{children}</Paper>;
}

export function EsqueletoLista({ n = 5, altura = 92 }: { n?: number; altura?: number }) {
  return (
    <Stack spacing={1.25} aria-busy="true" aria-label="Carregando" role="status" data-testid="esqueleto">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} variant="rounded" animation="wave" height={altura} sx={{ borderRadius: '14px' }} />
      ))}
    </Stack>
  );
}

export function EsqueletoResumo() {
  return (
    <Stack spacing={2} aria-busy="true" role="status" aria-label="Carregando resumo" data-testid="esqueleto">
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.25 }}>
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} variant="rounded" animation="wave" height={88} sx={{ borderRadius: '14px' }} />)}
      </Box>
      <Skeleton variant="rounded" animation="wave" height={140} sx={{ borderRadius: '14px' }} />
    </Stack>
  );
}

export function ErroBloco({ erro, aoTentar }: { erro: unknown; aoTentar?: () => void }) {
  return (
    <Alert severity="error" action={aoTentar ? <Button color="inherit" size="small" onClick={aoTentar}>Tentar de novo</Button> : undefined}>
      {textoDoErro(erro)}
    </Alert>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return <Typography sx={{ color: c.cinza, textAlign: 'center', py: 4 }}>{texto}</Typography>;
}

export function Titulo({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <Stack direction="row" sx={{ mb: 1, alignItems: 'center', justifyContent: 'space-between' }}>
      <Typography component="h2" sx={{ fontWeight: 800, fontSize: 18, color: c.navy }}>{children}</Typography>
      {extra}
    </Stack>
  );
}

export function SeloStatus({ status }: { status: string }) {
  const cor = status === 'aprovada' ? c.verde : status === 'rejeitada' ? c.vermelho : c.laranjaTexto;
  const rotulo = status === 'aprovada' ? 'Aprovada' : status === 'rejeitada' ? 'Rejeitada' : 'Pendente';
  return <Box component="span" sx={{ flex: 'none', alignSelf: 'flex-start', px: 1, py: '2px', borderRadius: '10px', border: `1.5px solid ${cor}`, color: cor, fontSize: 12, fontWeight: 800 }}>{rotulo}</Box>;
}

// ---------- paginação
export const TAMANHO_PAGINA = 20;

export function Paginacao({ total, pagina, aoMudar, carregando }: { total: number; pagina: number; aoMudar: (p: number) => void; carregando?: boolean }) {
  const ate = Math.min(total, (pagina + 1) * TAMANHO_PAGINA);
  const de = total === 0 ? 0 : pagina * TAMANHO_PAGINA + 1;
  return (
    <Stack direction="row" sx={{ mt: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
      <Button size="small" variant="outlined" disabled={pagina === 0 || carregando} onClick={() => aoMudar(pagina - 1)}>Anterior</Button>
      <Typography sx={{ fontSize: 13.5, color: c.cinza }}>{de}–{ate} de {total}</Typography>
      <Button size="small" variant="outlined" disabled={ate >= total || carregando} onClick={() => aoMudar(pagina + 1)}>Próxima</Button>
    </Stack>
  );
}

// ---------- confirmação (ações destrutivas)
export interface PedidoConfirmacao {
  titulo: string;
  texto: string;
  confirmar: string;
  /** pede um motivo (opcional) que vai junto da ação */
  motivo?: boolean;
  perigo?: boolean;
  acao: (motivo: string) => Promise<unknown> | unknown;
}

export function ConfirmarDialog({ pedido, aoFechar }: { pedido: PedidoConfirmacao | null; aoFechar: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const fechar = () => { if (!ocupado) { setMotivo(''); aoFechar(); } };
  const confirmar = async () => {
    if (!pedido) return;
    setOcupado(true);
    try { await pedido.acao(motivo.trim()); } finally { setOcupado(false); setMotivo(''); aoFechar(); }
  };
  return (
    <Dialog open={!!pedido} onClose={fechar} fullWidth maxWidth="xs" aria-labelledby="confirmar-titulo">
      <DialogTitle id="confirmar-titulo" sx={{ fontWeight: 800 }}>{pedido?.titulo}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ color: c.grafite }}>{pedido?.texto}</DialogContentText>
        {pedido?.motivo && (
          <TextField label="Motivo (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} fullWidth multiline minRows={2} sx={{ mt: 2 }} />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={fechar} disabled={ocupado}>Cancelar</Button>
        <Button variant="contained" color={pedido?.perigo ? 'error' : 'primary'} onClick={confirmar} disabled={ocupado}>{ocupado ? 'Aguarde…' : pedido?.confirmar}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Estado do diálogo de confirmação + o elemento a renderizar. */
export function useConfirmar() {
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const dialogo = <ConfirmarDialog pedido={pedido} aoFechar={() => setPedido(null)} />;
  return { pedir: setPedido, dialogo };
}
