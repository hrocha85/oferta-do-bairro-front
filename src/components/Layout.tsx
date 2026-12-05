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
import { Icon, Logo, Pill } from './ui';
import { AvisoResponsabilidade } from './AvisoResponsabilidade';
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
        position: 'sticky',
        top: 0,
        zIndex: 100,
        bgcolor: '#fff',
        borderBottom: `1.5px solid ${c.borda}`,
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        width: '100%',
        flex: 'none',
      }}
    >
      <Box
        sx={{
          maxWidth: 1240,
          width: '100%',
          mx: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { md: 3, lg: 4 },
          py: 1.5,
        }}
      >
        {/* Lado Esquerdo: Logo clicável */}
        <ButtonBase
          onClick={() => nav('/')}
          sx={{ borderRadius: '12px', p: '4px 8px', outline: 'none' }}
          aria-label="Ir para a página inicial"
        >
          <Logo size={28} />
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
                aria-label={a.label}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  px: { md: '14px', lg: '16px' },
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
                {/* Em telas médias só o ícone, para o header caber na janela */}
                <Box component="span" sx={{ display: { md: 'none', lg: 'inline' } }}>{a.label}</Box>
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
            aria-label={e.bairro ? `Bairro: ${e.bairro}. Trocar bairro` : 'Informar meu bairro para melhorar a distância'}
          >
            <Icon name="map" size={18} /> {e.bairro || 'Informar meu bairro'}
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
    </Box>
  );
}

/** Moldura de tela responsiva: adaptação fluida para Desktop e Mobile PWA */
export function Tela({
  children,
  aba,
  rodape,
  semFaixa: _semFaixa,
  fundo,
  fixa,
  semAviso,
}: {
  children: ReactNode;
  aba?: string | false;
  rodape?: ReactNode;
  semFaixa?: boolean;
  fundo?: ReactNode;
  /** Tela que ocupa exatamente a janela (ex.: mapa): no desktop não rola a página, o conteúdo preenche o espaço abaixo do header. */
  fixa?: boolean;
  /** Oculta o aviso padrão do Layout quando a tela já o exibe em posição específica (ex.: Detalhe). */
  semAviso?: boolean;
}) {
  const nav = useNavigate();
  const loc = useLocation();
  const { toast, fecharAviso } = useApp();
  const rotaAtual = ABAS.find((a) => a.to === loc.pathname)?.to ?? false;
  const abaAtiva = (aba !== undefined && aba !== false) ? aba : rotaAtual;

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100%',
        bgcolor: '#fff',
        display: 'flex',
        flexDirection: 'column',
        height: { xs: '100dvh', md: fixa ? '100dvh' : 'auto' },
        overflow: { xs: 'hidden', md: fixa ? 'hidden' : 'visible' },
        position: 'relative',
      }}
    >
      {fundo}

    {/* Header no Desktop (apresentado em todas as telas) */}
    <DesktopHeader atual={abaAtiva} />

      {/* Conteúdo principal */}
      <Box
        component="main"
        sx={{
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          // Mobile: o `main` é o container de rolagem (altura da janela). Desktop: quem rola é a página,
          // então o `main` não pode virar container (overflow-x ≠ visible forçaria overflow-y: auto e prenderia a roda).
          overflowY: { xs: 'auto', md: fixa ? 'hidden' : 'visible' },
          overflowX: { xs: 'hidden', md: fixa ? 'hidden' : 'visible' },
          position: 'relative',
          zIndex: 1,
          overscrollBehavior: { xs: 'contain', md: 'auto' },
        }}
      >
        {children}
        {!semAviso && !fixa && <AvisoResponsabilidade />}
      </Box>

      {/* Rodapé fixo opcional (ex: ações de detalhe da oferta) */}
      {rodape}

      {/* Aviso em barra fixa acima da navegação para telas de altura fixa (ex.: Mapa) */}
      {!semAviso && fixa && <AvisoResponsabilidade variante="barra" />}

      {/* Barra de navegação inferior (apenas no Mobile/Tablet vertical) */}
      {aba !== false && (
        <BottomNavigation
          component="nav"
          aria-label="Navegação principal"
          showLabels
          value={abaAtiva}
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
  );
}
