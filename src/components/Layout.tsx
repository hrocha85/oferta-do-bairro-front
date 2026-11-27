import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  ButtonBase,
  Chip,
  Snackbar,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../data/store';
import { FaixaPrototipo, Icon, Logo, Pill } from './ui';
import type { IconName } from '../art/art';
import { c } from '../theme';

export const ABAS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Início', icon: 'home' },
  { to: '/mapa', label: 'Mapa', icon: 'map' },
  { to: '/lista', label: 'Lista', icon: 'list' },
  { to: '/contribuir', label: 'Contribuir', icon: 'plus' },
  { to: '/perfil', label: 'Perfil', icon: 'user' },
];

/** Cabeçalho exibido exclusivamente em telas maiores (tablets horizontais e desktops) */
function DesktopHeader({ atual }: { atual: string | false }) {
  const nav = useNavigate();
  const { e } = useApp();

  return (
    <Box
      component="header"
      sx={{
        display: { xs: 'none', md: 'flex' },
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 3,
        py: 1.5,
        borderBottom: `1.5px solid ${c.borda}`,
        bgcolor: '#fff',
        flex: 'none',
        zIndex: 10,
      }}
    >
      {/* Lado Esquerdo: Logo clicável */}
      <ButtonBase
        onClick={() => nav('/')}
        sx={{ borderRadius: '12px', p: '4px 8px', outline: 'none' }}
        aria-label="Ir para a página inicial"
      >
        <Logo size={26} />
      </ButtonBase>

      {/* Centro: Links de Navegação */}
      <Box
        component="nav"
        aria-label="Navegação desktop"
        sx={{
          display: 'flex',
          gap: 1,
          bgcolor: c.azulClaro,
          p: '4px',
          borderRadius: '99px',
        }}
      >
        {ABAS.map((a) => {
          const ativo = atual === a.to;
          return (
            <ButtonBase
              key={a.to}
              onClick={() => nav(a.to)}
              aria-current={ativo ? 'page' : undefined}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                px: '16px',
                py: '8px',
                borderRadius: '99px',
                fontWeight: 700,
                fontSize: 16,
                fontFamily: 'inherit',
                color: ativo ? '#fff' : c.azulNoite,
                bgcolor: ativo ? c.azul : 'transparent',
                transition: 'all .2s ease',
                '&:hover': {
                  bgcolor: ativo ? c.azulNoite : 'rgba(20, 80, 180, 0.08)',
                },
              }}
            >
              <Icon name={a.icon} size={22} color={ativo ? '#fff' : c.azulNoite} />
              {a.label}
            </ButtonBase>
          );
        })}
      </Box>

      {/* Lado Direito: Bairro e Pontos */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Pill
          onClick={() => nav('/boas-vindas')}
          sx={{
            bgcolor: c.azulClaro,
            color: c.azulNoite,
            fontSize: 16,
            px: '14px',
            py: '6px',
            minHeight: 40,
            whiteSpace: 'nowrap',
          }}
          aria-label={`Bairro: ${e.bairro || 'Vila Esperança'}. Trocar bairro`}
        >
          <Icon name="map" size={18} /> {e.bairro || 'Vila Esperança'}
        </Pill>

        <Chip
          onClick={() => nav('/perfil')}
          label={`${e.pontos} pts`}
          sx={{
            bgcolor: c.laranjaClaro,
            color: c.laranjaTexto,
            fontWeight: 800,
            fontSize: 15,
            height: 38,
            cursor: 'pointer',
            border: `1.5px solid ${c.laranja}`,
            '&:hover': { bgcolor: '#ffe1c4' },
          }}
        />
      </Box>
    </Box>
  );
}

/** Moldura de tela responsiva: adaptação fluida para Desktop e Mobile PWA */
export function Tela({
  children,
  aba,
  rodape,
  semFaixa,
  fundo,
}: {
  children: ReactNode;
  aba?: string | false;
  rodape?: ReactNode;
  semFaixa?: boolean;
  fundo?: ReactNode;
}) {
  const nav = useNavigate();
  const loc = useLocation();
  const { toast, fecharAviso } = useApp();
  const atual = aba ?? ABAS.find((a) => a.to === loc.pathname)?.to ?? false;

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100%',
        bgcolor: { xs: '#fff', md: '#F1F5F9' },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 0, md: '16px 20px' },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          height: { xs: '100dvh', md: 'calc(100dvh - 32px)' },
          maxHeight: { md: 940 },
          width: '100%',
          maxWidth: { xs: '100%', sm: 540, md: 1040, lg: 1180 },
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#fff',
          overflow: 'hidden',
          borderRadius: { xs: 0, md: '24px' },
          boxShadow: { xs: 'none', md: '0 12px 36px rgba(15, 23, 42, 0.08)' },
          border: { xs: 'none', md: `1.5px solid ${c.borda}` },
        }}
      >
        {fundo}

        {/* Faixa do protótipo no topo */}
        {!semFaixa && (
          <Box sx={{ position: 'relative', zIndex: 2 }}>
            <FaixaPrototipo />
          </Box>
        )}

        {/* Header no Desktop */}
        {aba !== false && <DesktopHeader atual={atual} />}

        {/* Conteúdo principal rolável */}
        <Box
          component="main"
          sx={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            position: 'relative',
            zIndex: 1,
            overscrollBehavior: 'contain',
          }}
        >
          {children}
        </Box>

        {/* Rodapé fixo opcional (ex: ações de detalhe da oferta) */}
        {rodape}

        {/* Barra de navegação inferior (apenas no Mobile/Tablet vertical) */}
        {aba !== false && (
          <BottomNavigation
            component="nav"
            aria-label="Navegação principal"
            showLabels
            value={atual}
            onChange={(_, v) => nav(v)}
            sx={{
              flex: 'none',
              position: 'relative',
              zIndex: 3,
              display: { xs: 'flex', md: 'none' },
              borderTop: `1px solid ${c.borda}`,
            }}
          >
            {ABAS.map((a) => (
              <BottomNavigationAction
                key={a.to}
                value={a.to}
                label={a.label}
                icon={<Icon name={a.icon} size={28} />}
              />
            ))}
          </BottomNavigation>
        )}

        <Snackbar
          open={!!toast}
          autoHideDuration={3500}
          onClose={fecharAviso}
          message={toast}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          sx={{ top: { xs: 48, md: 24 } }}
        />
      </Box>
    </Box>
  );
}
