import { BottomNavigation, BottomNavigationAction, Box, Snackbar } from '@mui/material';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../data/store';
import { FaixaPrototipo, Icon } from './ui';
import type { IconName } from '../art/art';

const ABAS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Início', icon: 'home' },
  { to: '/mapa', label: 'Mapa', icon: 'map' },
  { to: '/lista', label: 'Lista', icon: 'list' },
  { to: '/contribuir', label: 'Contribuir', icon: 'plus' },
  { to: '/perfil', label: 'Perfil', icon: 'user' },
];

/** Moldura de tela: faixa "Protótipo", área rolável, barra inferior opcional e rodapé fixo opcional */
export function Tela({ children, aba, rodape, semFaixa, fundo }: { children: ReactNode; aba?: string | false; rodape?: ReactNode; semFaixa?: boolean; fundo?: ReactNode }) {
  const nav = useNavigate();
  const loc = useLocation();
  const { toast, fecharAviso } = useApp();
  const atual = aba ?? ABAS.find((a) => a.to === loc.pathname)?.to ?? false;
  return (
    <Box sx={{ position: 'relative', height: '100dvh', maxWidth: 480, mx: 'auto', display: 'flex', flexDirection: 'column', bgcolor: '#fff', overflow: 'hidden', boxShadow: { sm: '0 0 0 1px #D5DCE6' } }}>
      {fundo}
      {!semFaixa && <Box sx={{ position: 'relative', zIndex: 2 }}><FaixaPrototipo /></Box>}
      <Box component="main" sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', position: 'relative', zIndex: 1, overscrollBehavior: 'contain' }}>{children}</Box>
      {rodape}
      {aba !== false && (
        <BottomNavigation component="nav" aria-label="Navegação principal" showLabels value={atual} onChange={(_, v) => nav(v)} sx={{ flex: 'none', position: 'relative', zIndex: 3 }}>
          {ABAS.map((a) => <BottomNavigationAction key={a.to} value={a.to} label={a.label} icon={<Icon name={a.icon} size={28} />} />)}
        </BottomNavigation>
      )}
      <Snackbar open={!!toast} autoHideDuration={3500} onClose={fecharAviso} message={toast} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} sx={{ top: { xs: 48 } }} />
    </Box>
  );
}
