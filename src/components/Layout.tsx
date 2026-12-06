import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  ButtonBase,
  Snackbar,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useRef } from 'react';
import { PillNovasOfertas } from './PillNovasOfertas';
import { ScrollMainProvider } from './ScrollMainContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../data/store';
import { useRotuloBairroCabecalho } from '../data/useRotuloBairroCabecalho';
import { Icon, Logo, Pill } from './ui';
import { AvisoResponsabilidade } from './AvisoResponsabilidade';
import { BannerCookies } from './BannerCookies';
import { BannerConfirmarEmail } from './BannerConfirmarEmail';
import { PwaInstallPrompt } from './pwa/PwaInstallPrompt';
import { IconeNavListaComContagem } from './IconeNavLista';
import { RodapeLinks } from './RodapeLinks';
import type { IconName } from '../art/art';
import { c, sh } from '../theme';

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
  const { rotulo: bairroRotulo, temBairro } = useRotuloBairroCabecalho();

  return (
    <Box
      component="header"
      sx={{
        display: { xs: 'none', md: 'flex' },
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'linear-gradient(180deg, #fdfcf8, #ede8da)',
        boxShadow: '0 1px 0 rgba(255,255,255,.9) inset, 0 2px 0 rgba(60,45,10,.10), 0 6px 14px rgba(60,45,10,.08)',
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
          py: 1.25,
        }}
      >
        {/* Lado Esquerdo: Logo clicável */}
        <ButtonBase
          onClick={() => nav('/')}
          sx={{ borderRadius: '12px', p: '4px 8px', minHeight: 44 }}
          aria-label="Ir para a página inicial"
        >
          <Logo size={22} />
        </ButtonBase>

        {/* Centro: Links de Navegação */}
        <Box
          component="nav"
          aria-label="Navegação desktop"
          sx={{
            display: 'flex',
            gap: 0.5,
            background: 'linear-gradient(180deg, #e5e0d2, #f2eee2)',
            boxShadow: sh.inset,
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
                  gap: '7px',
                  px: { md: '14px', lg: '16px' },
                  minHeight: 44,
                  borderRadius: '99px',
                  fontWeight: 800,
                  fontSize: 15,
                  fontFamily: 'inherit',
                  color: ativo ? '#fff' : c.navy,
                  background: ativo ? `linear-gradient(180deg, ${c.navy3}, ${c.navy2})` : 'transparent',
                  boxShadow: ativo ? sh.pressed : 'none',
                  textShadow: ativo ? '0 -1px 0 rgba(0,0,0,.4)' : '0 1px 0 rgba(255,255,255,.7)',
                  transition: 'all .15s ease',
                  '&:hover': {
                    background: ativo ? `linear-gradient(180deg, ${c.navy3}, ${c.navy2})` : 'rgba(13, 42, 92, 0.08)',
                  },
                }}
              >
                {a.icon === 'plus' && !ativo ? (
                  <Box
                    component="span"
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      background: `linear-gradient(180deg, ${c.orange2}, ${c.orange3})`,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,.6), 0 2px 0 #b85a05',
                      color: '#fff',
                    }}
                  >
                    <Icon name="plus" size={16} color="#fff" />
                  </Box>
                ) : a.to === '/lista' ? (
                  <IconeNavListaComContagem count={e.lista.length} size={20} ativo={ativo} />
                ) : (
                  <Icon name={a.icon} size={20} color={ativo ? '#fff' : c.navy} />
                )}
                <Box component="span" sx={{ display: { md: 'none', lg: 'inline' } }}>{a.label}</Box>
              </ButtonBase>
            );
          })}
        </Box>

        {/* Lado Direito: Bairro */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Pill
            onClick={() => nav('/boas-vindas')}
            sx={{
              fontSize: 14,
              px: '14px',
              minHeight: 44,
              whiteSpace: 'nowrap',
            }}
            aria-label={temBairro ? `Bairro: ${bairroRotulo}. Trocar bairro` : 'Escolher local para melhorar a distância'}
          >
            <Icon name="map" size={18} color={c.orange} /> {bairroRotulo}
          </Pill>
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
  const { e, toast, toastAcao, fecharAviso } = useApp();
  const rotaAtual = ABAS.find((a) => a.to === loc.pathname)?.to ?? false;
  const abaAtiva = (aba !== undefined && aba !== false) ? aba : rotaAtual;
  const mainRef = useRef<HTMLElement>(null);

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100%',
        background: `radial-gradient(120% 60% at 50% 0, #fbf9f3 0, ${c.bg} 60%)`,
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {fundo}

      <ScrollMainProvider scrollRef={mainRef}>
      {/* Header no Desktop */}
      <DesktopHeader atual={abaAtiva} />

      {/* Conteúdo principal */}
      <Box
        component="main"
        ref={mainRef}
        sx={{
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflowY: fixa ? 'hidden' : 'auto',
          overflowX: 'hidden',
          position: 'relative',
          zIndex: 1,
          overscrollBehavior: 'none',
          touchAction: 'pan-y',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <BannerConfirmarEmail />
        {children}
        {!semAviso && !fixa && <AvisoResponsabilidade />}
        {!fixa && <RodapeLinks />}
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
          }}
        >
          {ABAS.map((a) => (
            <BottomNavigationAction
              key={a.to}
              value={a.to}
              label={a.label}
              icon={
                a.icon === 'plus' ? (
                  <Box
                    component="span"
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      mt: '-1px',
                      display: 'grid',
                      placeItems: 'center',
                      background: `linear-gradient(180deg, ${c.orange2}, ${c.orange3})`,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,.6), 0 2px 0 #b85a05, 0 4px 6px rgba(184,90,5,.3)',
                      color: '#fff',
                    }}
                  >
                    <Icon name="plus" size={18} color="#fff" />
                  </Box>
                ) : a.to === '/lista' ? (
                  <IconeNavListaComContagem count={e.lista.length} size={24} />
                ) : (
                  <Icon name={a.icon} size={24} />
                )
              }
            />
          ))}
        </BottomNavigation>
      )}

      <PillNovasOfertas />

      <Snackbar
        open={!!toast}
        autoHideDuration={toastAcao ? 5000 : 3500}
        onClose={fecharAviso}
        message={toast}
        action={
          toastAcao ? (
            <ButtonBase
              onClick={() => {
                const fn = toastAcao.onClick;
                fecharAviso();
                fn();
              }}
              sx={{
                color: c.tag,
                fontFamily: 'inherit',
                fontWeight: 800,
                fontSize: 14,
                px: '10px',
                py: '6px',
                minHeight: 36,
                borderRadius: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                '&:hover': { bgcolor: 'rgba(255,255,255,.12)' },
              }}
            >
              {toastAcao.label}
            </ButtonBase>
          ) : undefined
        }
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ top: { xs: 48, md: 24 } }}
      />

      <BannerCookies />
      <PwaInstallPrompt />
      </ScrollMainProvider>
    </Box>
  );
}
