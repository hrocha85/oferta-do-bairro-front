import { Box, Button, ButtonBase, Skeleton, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiAtiva } from '../data/api';
import { EVENTO_SESSAO, lerSessao } from '../data/contaApi';
import { c } from '../theme';
import { ehAdmin, SemPermissao, type Resumo as ResumoT } from './adminApi';
import { Aprovacoes } from './Aprovacoes';
import { AvisoProvider, EsqueletoLista } from './comum';
import { useAdmGet } from './dados';
import { Denuncias } from './Denuncias';
import { Importacoes } from './Importacoes';
import { Resumo } from './Resumo';
import { Usuarios } from './Usuarios';

// Ofertas e Lojas têm diálogos de edição: carregam só quando a aba é aberta.
const Ofertas = lazy(() => import('./Ofertas').then((m) => ({ default: m.Ofertas })));
const Lojas = lazy(() => import('./Lojas').then((m) => ({ default: m.Lojas })));

export type Aba = 'resumo' | 'aprovacoes' | 'ofertas' | 'lojas' | 'usuarios' | 'importacoes' | 'denuncias';
export const ABAS: { v: Aba; r: string }[] = [
  { v: 'resumo', r: 'Resumo' }, { v: 'aprovacoes', r: 'Aprovações' }, { v: 'ofertas', r: 'Ofertas' }, { v: 'lojas', r: 'Lojas' },
  { v: 'usuarios', r: 'Usuários' }, { v: 'importacoes', r: 'Importações' }, { v: 'denuncias', r: 'Denúncias' },
];
export const abaValida = (s: string | null): Aba => (ABAS.some((a) => a.v === s) ? (s as Aba) : 'resumo');

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: '100dvh', background: `radial-gradient(120% 60% at 50% 0, #fbf9f3 0, ${c.bg} 60%)`, pb: 4 }}>
      <Box sx={{ maxWidth: 1100, mx: 'auto', px: { xs: 1.5, md: 3 }, pt: 1.5 }}>{children}</Box>
    </Box>
  );
}

function Cabecalho({ sub }: { sub?: string }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ mb: 1.5, alignItems: 'center' }}>
      <Button component={Link} to="/perfil" size="small" variant="outlined" aria-label="Voltar ao perfil">Voltar</Button>
      <Box>
        <Typography component="h1" sx={{ fontWeight: 800, fontSize: 20, color: c.navy, lineHeight: 1.1 }}>Painel de administração</Typography>
        {sub && <Typography sx={{ fontSize: 12.5, color: c.cinza }}>{sub}</Typography>}
      </Box>
    </Stack>
  );
}

export function SemAcesso({ logado, aoEntrar, aoTrocarConta, indisponivel }: { logado: boolean; aoEntrar: () => void; aoTrocarConta: () => void; indisponivel?: boolean }) {
  return (
    <Moldura>
      <Cabecalho />
      <Box sx={{ textAlign: 'center', py: 6, px: 2 }} role="alert">
        <Typography component="h2" sx={{ fontWeight: 800, fontSize: 24, color: c.navy }}>Sem acesso</Typography>
        <Typography sx={{ color: c.grafite, mt: 1, maxWidth: 420, mx: 'auto' }}>
          {indisponivel ? 'O painel não está disponível neste ambiente.' : logado
            ? 'Esta conta não é de administrador. Entre com a conta Google de administração para abrir o painel.'
            : 'O painel é só para administradores. Entre com a conta Google de administração.'}
        </Typography>
        {!indisponivel && (
          <Stack spacing={1} sx={{ mt: 3, maxWidth: 320, mx: 'auto' }}>
            <Button variant="contained" onClick={logado ? aoTrocarConta : aoEntrar}>{logado ? 'Entrar com outra conta' : 'Entrar com Google'}</Button>
            <Button component={Link} to="/" variant="text">Voltar ao app</Button>
          </Stack>
        )}
      </Box>
    </Moldura>
  );
}

function EsqueletoPainel() {
  return (
    <Moldura>
      <Cabecalho />
      <Box aria-busy="true" role="status" aria-label="Verificando acesso" data-testid="esqueleto">
        <Skeleton variant="rounded" animation="wave" height={48} sx={{ borderRadius: '12px', mb: 1.5 }} />
        <EsqueletoLista n={4} altura={96} />
      </Box>
    </Moldura>
  );
}

function Conteudo({ email }: { email?: string }) {
  const [params, setParams] = useSearchParams();
  const aba = abaValida(params.get('aba'));
  const [filtroLojas, setFiltroLojas] = useState<'' | 'sem-horario'>('');
  const resumo = useAdmGet<ResumoT>('resumo', '/api/admin/resumo');
  const p = resumo.data?.pendentes;
  const contagem: Partial<Record<Aba, number>> = p ? { aprovacoes: p.postagens + p.fotos + p.solicitacoes, denuncias: p.reportes + p.comentarios, ofertas: p.ofertas } : {};
  const ir = (a: string, filtro?: string) => { setFiltroLojas(filtro === 'sem-horario' ? 'sem-horario' : ''); setParams({ aba: abaValida(a) }, { replace: false }); };

  return (
    <Moldura>
      <Cabecalho sub={email} />
      <Box role="tablist" aria-label="Seções do painel" sx={{ display: 'flex', gap: 0.5, overflowX: 'auto', mb: 1.5, borderBottom: `1px solid ${c.borda}`, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {ABAS.map((a) => {
          const ativa = a.v === aba;
          const n = contagem[a.v] ?? 0;
          return (
            <ButtonBase key={a.v} onClick={() => ir(a.v)} aria-current={ativa ? 'page' : undefined} role="tab" aria-selected={ativa}
              sx={{ flex: 'none', px: 1.75, py: 1.25, gap: 0.75, fontWeight: 800, fontSize: 15, color: ativa ? c.navy : c.cinza, borderBottom: `3px solid ${ativa ? c.laranja : 'transparent'}`, mb: '-1px', fontFamily: 'inherit' }}>
              {a.r}
              {n > 0 && <Box component="span" sx={{ minWidth: 20, height: 20, px: 0.5, borderRadius: 10, bgcolor: c.laranja, color: '#fff', fontSize: 12, lineHeight: '20px', textAlign: 'center' }}>{n > 99 ? '99+' : n}</Box>}
            </ButtonBase>
          );
        })}
      </Box>
      {aba === 'resumo' && <Resumo irPara={ir} />}
      {aba === 'aprovacoes' && <Aprovacoes />}
      <Suspense fallback={<EsqueletoLista />}>
        {aba === 'ofertas' && <Ofertas />}
        {aba === 'lojas' && <Lojas key={filtroLojas} estadoInicial={filtroLojas} />}
      </Suspense>
      {aba === 'usuarios' && <Usuarios {...(email ? { meuEmail: email } : {})} />}
      {aba === 'importacoes' && <Importacoes />}
      {aba === 'denuncias' && <Denuncias />}
    </Moldura>
  );
}

/** Rota `/admin`. O acesso é conferido no servidor (`/api/me`); quem não for admin vê "Sem acesso". */
export default function PainelAdmin() {
  const { user, openLoginModal, logout } = useAuth();
  const [sessao, setSessao] = useState(lerSessao);
  useEffect(() => {
    const atualizar = () => setSessao(lerSessao());
    window.addEventListener(EVENTO_SESSAO, atualizar);
    return () => window.removeEventListener(EVENTO_SESSAO, atualizar);
  }, []);

  const acesso = useQuery({
    queryKey: ['adm-acesso', sessao?.usuarioId ?? null],
    queryFn: ({ signal }) => ehAdmin(signal),
    enabled: apiAtiva && !!sessao,
    staleTime: 60_000,
    retry: (n, e) => n < 1 && !(e instanceof SemPermissao),
  });

  const entrar = () => openLoginModal({ reason: 'Entre com a conta Google de administração para abrir o painel.' });
  const trocarConta = () => { logout(); entrar(); };

  if (!apiAtiva) return <SemAcesso logado={!!user} aoEntrar={entrar} aoTrocarConta={trocarConta} indisponivel />;
  if (!sessao) return <SemAcesso logado={!!user} aoEntrar={entrar} aoTrocarConta={trocarConta} />;
  if (acesso.isPending) return <EsqueletoPainel />;
  if (acesso.isError || !acesso.data) return <SemAcesso logado aoEntrar={entrar} aoTrocarConta={trocarConta} />;
  return <AvisoProvider><Conteudo {...(user?.email ? { email: user.email } : {})} /></AvisoProvider>;
}
