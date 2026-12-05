import {
  Box,
  Button,
  ButtonBase,
  Drawer,
  IconButton,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Icon } from '../ui';
import { c, sh } from '../../theme';
import {
  AndroidLogo,
  AppleLogo,
  PwaIconChevronDown,
  PwaIconChevronLeft,
  PwaIconChevronRight,
  PwaIconDownload,
  PwaIconMonitorDown,
  PwaIconMoreVertical,
  PwaIconPlusSquare,
  PwaIconShare,
} from './pwaIcons';
import { hasPwaChromeBlockers, subscribePwaChromeGate } from './pwaChromeGate';
import { PWA_DISMISS_KEY, PWA_INSTALL_EVENT, PWA_TEXTOS } from './pwaTextos';
import {
  getPwaDevicePlatform,
  isMobileBrowser,
  isMobileViewport,
  isPwaStandalone,
  type PwaDevicePlatform,
} from './pwaUtils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isPwaInstallExcludedPath(path: string) {
  return (
    path.startsWith('/boas-vindas') ||
    path.startsWith('/termos') ||
    path.startsWith('/privacidade')
  );
}

function readDemoPlatform(): PwaDevicePlatform | null {
  try {
    const v = sessionStorage.getItem('oferta-demo-pwa-platform');
    if (v === 'ios' || v === 'android') return v;
  } catch {
    /* ignore */
  }
  return null;
}

const drawerPaperSx = {
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
  px: 2,
  pt: 2,
  pb: 3,
  maxWidth: 480,
  mx: 'auto',
  width: '100%',
  boxShadow: sh.card,
  border: `2px solid ${c.borda}`,
  maxHeight: '90dvh',
  overflowY: 'auto',
};

function PwaSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Drawer anchor="bottom" open={open} onClose={onClose} slotProps={{ root: { keepMounted: true } }} sx={{ '& .MuiDrawer-paper': drawerPaperSx }}>
      <Box role="dialog" aria-labelledby="pwa-sheet-title">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography id="pwa-sheet-title" variant="h3" sx={{ fontSize: 22, pr: 1 }}>
            {title}
          </Typography>
          <IconButton onClick={onClose} aria-label="Fechar" size="small">
            <Icon name="x" size={22} />
          </IconButton>
        </Box>
        {children}
      </Box>
    </Drawer>
  );
}

function PassoTutorial({
  numero,
  titulo,
  desc,
  icon,
  iconBg,
  iconColor,
}: {
  numero: number;
  titulo: string;
  desc: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.25,
        borderRadius: '14px',
        border: `1.5px solid ${c.borda}`,
        bgcolor: c.paper,
        p: 1.25,
        boxShadow: '0 1px 0 rgba(255,255,255,.85) inset',
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          borderRadius: '10px',
          bgcolor: iconBg,
          color: iconColor,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 800, color: c.navy, lineHeight: 1.2 }}>
          {numero}. {titulo}
        </Typography>
        <Typography sx={{ fontSize: 13, color: c.muted, lineHeight: 1.35, mt: 0.25 }}>{desc}</Typography>
      </Box>
    </Box>
  );
}

export function PwaInstallPrompt() {
  const rawPath = useLocation().pathname;
  const { isAuthenticated } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<PwaDevicePlatform>('unknown');
  const [showModal, setShowModal] = useState(false);
  const [showOtherOptionsView, setShowOtherOptionsView] = useState(false);
  const [comingSoonTarget, setComingSoonTarget] = useState<'apple' | 'android' | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [chromeBlocked, setChromeBlocked] = useState(false);

  const handleDirectInstall = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          setIsDismissed(true);
        }
        setDeferredPrompt(null);
      } catch {
        setShowOtherOptionsView(false);
        setShowModal(true);
      }
      return;
    }
    setShowOtherOptionsView(false);
    setShowModal(true);
  }, [deferredPrompt]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isPwaStandalone()) {
      setIsInstalled(true);
      return;
    }

    try {
      const raw = window.localStorage.getItem(PWA_DISMISS_KEY);
      if (raw) {
        const dismissedAt = Number(raw);
        if (Number.isFinite(dismissedAt) && Date.now() - dismissedAt < 30 * 24 * 60 * 60 * 1000) {
          setIsDismissed(true);
        }
      }
    } catch {
      /* ignore */
    }

    const demo = readDemoPlatform();
    setPlatform(demo ?? getPwaDevicePlatform());

    const updateMobile = () => {
      setIsMobile(isMobileBrowser() || isMobileViewport());
    };
    updateMobile();
    setMounted(true);
    setChromeBlocked(hasPwaChromeBlockers());

    window.addEventListener('resize', updateMobile);
    const unsubGate = subscribePwaChromeGate(() => setChromeBlocked(hasPwaChromeBlockers()));

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsDismissed(true);
      setDeferredPrompt(null);
      setShowModal(false);
      setShowOtherOptionsView(false);
      setComingSoonTarget(null);
    };

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    const handleStandaloneChange = () => {
      if (isPwaStandalone()) {
        setIsInstalled(true);
        setIsDismissed(true);
      }
    };

    const handleExternalTrigger = () => {
      void handleDirectInstall();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneMq.addEventListener?.('change', handleStandaloneChange);
    window.addEventListener(PWA_INSTALL_EVENT, handleExternalTrigger);

    return () => {
      window.removeEventListener('resize', updateMobile);
      unsubGate();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneMq.removeEventListener?.('change', handleStandaloneChange);
      window.removeEventListener(PWA_INSTALL_EVENT, handleExternalTrigger);
    };
  }, [handleDirectInstall]);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(PWA_DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  };

  const excludedPath = isPwaInstallExcludedPath(rawPath);
  const showFloatingPill =
    mounted &&
    !isInstalled &&
    !isDismissed &&
    isMobile &&
    !excludedPath &&
    !chromeBlocked &&
    !isAuthenticated;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    delete document.documentElement.dataset.pwaInstall;
    document.documentElement.style.removeProperty('--oferta-pwa-install-space');
    if (showFloatingPill) {
      document.documentElement.dataset.pwaInstall = '1';
      document.documentElement.style.setProperty('--oferta-pwa-install-space', '3.25rem');
    }
    return () => {
      delete document.documentElement.dataset.pwaInstall;
      document.documentElement.style.removeProperty('--oferta-pwa-install-space');
    };
  }, [showFloatingPill]);

  if (!mounted || isInstalled) return null;

  const rotaComAba = ABAS_ROUTES.has(rawPath);
  const bottomPx = rotaComAba
    ? 'calc(env(safe-area-inset-bottom, 0px) + 4.75rem)'
    : 'calc(env(safe-area-inset-bottom, 0px) + 1rem)';

  const tutorialTitle =
    platform === 'ios'
      ? PWA_TEXTOS.tutorialTitleIos
      : platform === 'android'
        ? PWA_TEXTOS.tutorialTitleAndroid
        : PWA_TEXTOS.tutorialTitleDesktop;

  const modalTitle = showOtherOptionsView ? PWA_TEXTOS.modalTitle : PWA_TEXTOS.iosGuideTitle;

  return (
    <>
      {showFloatingPill ? (
        <Box
          component="aside"
          data-pwa-install-pill="1"
          aria-label={PWA_TEXTOS.installTitle}
          sx={{
            position: 'fixed',
            zIndex: 1100,
            left: '50%',
            transform: 'translateX(-50%)',
            bottom: bottomPx,
            display: { xs: 'inline-flex', md: 'none' },
            alignItems: 'center',
            gap: 0.5,
            width: 'max-content',
            maxWidth: '92vw',
            pl: 1.25,
            pr: 0.75,
            py: 0.75,
            borderRadius: '99px',
            border: `1.5px solid rgba(247, 134, 30, 0.45)`,
            background: `linear-gradient(180deg, ${c.paper}, ${c.paper2})`,
            boxShadow: sh.card,
          }}
        >
          <ButtonBase
            onClick={() => void handleDirectInstall()}
            aria-label={PWA_TEXTOS.installButton}
            sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 1, borderRadius: '99px', py: 0.25, pr: 0.25 }}
          >
            <Box
              sx={{
                width: 28,
                height: 28,
                flex: 'none',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                bgcolor: c.laranjaClaro,
                color: c.laranjaTexto,
                boxShadow: sh.inset,
              }}
            >
              <PwaIconDownload size={15} />
            </Box>
            <Typography component="span" sx={{ fontSize: 13, fontWeight: 800, color: c.navy, whiteSpace: 'nowrap' }}>
              {PWA_TEXTOS.installButton}
            </Typography>
          </ButtonBase>

          <Box sx={{ width: '1px', height: 16, bgcolor: c.borda, mx: 0.25 }} aria-hidden />

          <IconButton
            size="small"
            aria-label={PWA_TEXTOS.otherOptionsButton}
            title={PWA_TEXTOS.otherOptionsButton}
            onClick={() => {
              setShowOtherOptionsView(false);
              setShowModal(true);
            }}
            sx={{ width: 28, height: 28, color: c.cinza }}
          >
            <PwaIconChevronDown size={16} />
          </IconButton>

          <Box sx={{ width: '1px', height: 16, bgcolor: c.borda, mx: 0.25 }} aria-hidden />

          <IconButton size="small" onClick={handleDismiss} aria-label={PWA_TEXTOS.dismiss} sx={{ width: 24, height: 24, color: c.cinza }}>
            <Icon name="x" size={14} />
          </IconButton>
        </Box>
      ) : null}

      <PwaSheet
        open={showModal}
        title={modalTitle}
        onClose={() => {
          setShowModal(false);
          setShowOtherOptionsView(false);
        }}
      >
        <Box sx={{ color: c.ink, pb: 1 }}>
          {!showOtherOptionsView ? (
            <>
              <Box
                sx={{
                  borderRadius: '18px',
                  border: `1.5px solid rgba(247, 134, 30, 0.35)`,
                  bgcolor: c.laranjaClaro,
                  p: 1.5,
                  mb: 2,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    {platform === 'ios' ? (
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.5,
                          px: 1,
                          py: 0.25,
                          borderRadius: '99px',
                          bgcolor: c.navy,
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        <AppleLogo size={12} />
                        {PWA_TEXTOS.tutorialBadgeIos}
                      </Box>
                    ) : platform === 'android' ? (
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.5,
                          px: 1,
                          py: 0.25,
                          borderRadius: '99px',
                          bgcolor: c.green,
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        <AndroidLogo size={12} />
                        {PWA_TEXTOS.tutorialBadgeAndroid}
                      </Box>
                    ) : (
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.5,
                          px: 1,
                          py: 0.25,
                          borderRadius: '99px',
                          bgcolor: c.azulClaro,
                          color: c.navy,
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        <Icon name="globe" size={12} />
                        {PWA_TEXTOS.tutorialBadgeDesktop}
                      </Box>
                    )}
                    <Typography component="span" sx={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.6, color: c.laranjaTexto }}>
                      PWA
                    </Typography>
                  </Box>
                  {deferredPrompt ? (
                    <Button
                      size="compact"
                      variant="contained"
                      color="secondary"
                      onClick={() => void handleDirectInstall()}
                      sx={{ fontSize: 11, fontWeight: 800, minHeight: 28, borderRadius: '99px', px: 1.25, gap: 0.5 }}
                    >
                      <PwaIconDownload size={12} />
                      {PWA_TEXTOS.installNow}
                    </Button>
                  ) : null}
                </Box>

                <Typography sx={{ fontSize: 13, fontWeight: 800, color: c.navy, mb: 1.25, lineHeight: 1.25 }}>{tutorialTitle}</Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {platform === 'ios' ? (
                    <>
                      <PassoTutorial
                        numero={1}
                        titulo={PWA_TEXTOS.iosGuideStep1Title}
                        desc={PWA_TEXTOS.iosGuideStep1Desc}
                        icon={<PwaIconShare size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={2}
                        titulo={PWA_TEXTOS.iosGuideStep2Title}
                        desc={PWA_TEXTOS.iosGuideStep2Desc}
                        icon={<PwaIconPlusSquare size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={3}
                        titulo={PWA_TEXTOS.iosGuideStep3Title}
                        desc={PWA_TEXTOS.iosGuideStep3Desc}
                        icon={<Icon name="check" size={18} color={c.green} />}
                        iconBg={c.verdeClaro}
                        iconColor={c.green}
                      />
                    </>
                  ) : platform === 'android' ? (
                    <>
                      <PassoTutorial
                        numero={1}
                        titulo={PWA_TEXTOS.androidGuideStep1Title}
                        desc={PWA_TEXTOS.androidGuideStep1Desc}
                        icon={<PwaIconMoreVertical size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={2}
                        titulo={PWA_TEXTOS.androidGuideStep2Title}
                        desc={PWA_TEXTOS.androidGuideStep2Desc}
                        icon={<PwaIconDownload size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={3}
                        titulo={PWA_TEXTOS.androidGuideStep3Title}
                        desc={PWA_TEXTOS.androidGuideStep3Desc}
                        icon={<Icon name="check" size={18} color={c.green} />}
                        iconBg={c.verdeClaro}
                        iconColor={c.green}
                      />
                    </>
                  ) : (
                    <>
                      <PassoTutorial
                        numero={1}
                        titulo={PWA_TEXTOS.desktopGuideStep1Title}
                        desc={PWA_TEXTOS.desktopGuideStep1Desc}
                        icon={<PwaIconMonitorDown size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={2}
                        titulo={PWA_TEXTOS.desktopGuideStep2Title}
                        desc={PWA_TEXTOS.desktopGuideStep2Desc}
                        icon={<PwaIconPlusSquare size={18} />}
                        iconBg={c.azulClaro}
                        iconColor={c.navy}
                      />
                      <PassoTutorial
                        numero={3}
                        titulo={PWA_TEXTOS.desktopGuideStep3Title}
                        desc={PWA_TEXTOS.desktopGuideStep3Desc}
                        icon={<Icon name="check" size={18} color={c.green} />}
                        iconBg={c.verdeClaro}
                        iconColor={c.green}
                      />
                    </>
                  )}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {deferredPrompt ? (
                  <Button variant="contained" color="secondary" fullWidth onClick={() => void handleDirectInstall()} sx={{ minHeight: 44, fontWeight: 800, gap: 1 }}>
                    <PwaIconDownload size={16} />
                    {PWA_TEXTOS.installNow}
                  </Button>
                ) : (
                  <Button variant="contained" color="secondary" fullWidth onClick={() => setShowModal(false)} sx={{ minHeight: 44, fontWeight: 800, gap: 1 }}>
                    <Icon name="check" size={18} />
                    {PWA_TEXTOS.iosGuideGotIt}
                  </Button>
                )}
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => setShowOtherOptionsView(true)}
                  sx={{ minHeight: 44, fontWeight: 700, gap: 0.5 }}
                >
                  {PWA_TEXTOS.otherOptionsButton}
                  <PwaIconChevronRight size={14} />
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase', color: c.cinza, mb: 1 }}>
                {PWA_TEXTOS.otherDownloadOptions}
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <OpcaoInstalacao
                  destaque
                  titulo={PWA_TEXTOS.optionPwaTitle}
                  desc={PWA_TEXTOS.optionPwaDesc}
                  badge={PWA_TEXTOS.optionPwaBadge}
                  icon={<Icon name="globe" size={22} color="#fff" />}
                  iconBg={`linear-gradient(180deg, ${c.orange2}, ${c.orange3})`}
                  onClick={() => {
                    setShowModal(false);
                    setShowOtherOptionsView(false);
                    void handleDirectInstall();
                  }}
                />
                <OpcaoInstalacao
                  titulo={PWA_TEXTOS.optionAppleTitle}
                  desc={PWA_TEXTOS.optionAppleDesc}
                  badge={PWA_TEXTOS.soon}
                  icon={<AppleLogo size={22} />}
                  iconBg={c.navy}
                  onClick={() => setComingSoonTarget('apple')}
                />
                <OpcaoInstalacao
                  titulo={PWA_TEXTOS.optionAndroidTitle}
                  desc={PWA_TEXTOS.optionAndroidDesc}
                  badge={PWA_TEXTOS.soon}
                  icon={<AndroidLogo size={22} />}
                  iconBg={c.green}
                  onClick={() => setComingSoonTarget('android')}
                />
              </Box>

              <Button
                variant="outlined"
                fullWidth
                onClick={() => setShowOtherOptionsView(false)}
                sx={{ mt: 2, minHeight: 44, fontWeight: 700, gap: 0.5 }}
              >
                <PwaIconChevronLeft size={14} />
                {PWA_TEXTOS.backToTutorial}
              </Button>
            </>
          )}
        </Box>
      </PwaSheet>

      <PwaSheet
        open={Boolean(comingSoonTarget)}
        title={comingSoonTarget === 'apple' ? PWA_TEXTOS.storeComingSoonAppleTitle : PWA_TEXTOS.storeComingSoonAndroidTitle}
        onClose={() => setComingSoonTarget(null)}
      >
        <Box sx={{ pb: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              borderRadius: '18px',
              border: `1.5px solid rgba(247, 134, 30, 0.35)`,
              bgcolor: c.laranjaClaro,
              p: 1.5,
              mb: 2,
            }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                flex: 'none',
                borderRadius: '12px',
                bgcolor: c.paper,
                display: 'grid',
                placeItems: 'center',
                boxShadow: sh.inset,
              }}
            >
              {comingSoonTarget === 'apple' ? <AppleLogo size={28} /> : <AndroidLogo size={28} />}
            </Box>
            <Typography sx={{ fontSize: 13, lineHeight: 1.45, color: c.ink }}>
              {comingSoonTarget === 'apple' ? PWA_TEXTOS.storeComingSoonAppleDesc : PWA_TEXTOS.storeComingSoonAndroidDesc}
            </Typography>
          </Box>
          <Button variant="contained" color="secondary" fullWidth onClick={() => { setComingSoonTarget(null); void handleDirectInstall(); }} sx={{ minHeight: 44, fontWeight: 800, gap: 1, mb: 1 }}>
            <PwaIconDownload size={16} />
            {PWA_TEXTOS.installWebVersion}
          </Button>
          <Button variant="outlined" fullWidth onClick={() => setComingSoonTarget(null)} sx={{ minHeight: 44, fontWeight: 700 }}>
            {PWA_TEXTOS.understood}
          </Button>
        </Box>
      </PwaSheet>
    </>
  );
}

function OpcaoInstalacao({
  titulo,
  desc,
  badge,
  icon,
  iconBg,
  destaque,
  onClick,
}: {
  titulo: string;
  desc: string;
  badge: string;
  icon: React.ReactNode;
  iconBg: string;
  destaque?: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        textAlign: 'left',
        borderRadius: '18px',
        p: 1.25,
        border: destaque ? `1.5px solid rgba(247, 134, 30, 0.45)` : `1.5px solid ${c.borda}`,
        bgcolor: destaque ? c.laranjaClaro : c.paper,
        boxShadow: sh.inset,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            flex: 'none',
            borderRadius: '12px',
            background: iconBg,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 800, color: c.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {titulo}
            </Typography>
            <Box
              component="span"
              sx={{
                px: 0.75,
                py: 0.15,
                borderRadius: '99px',
                fontSize: 10,
                fontWeight: 800,
                bgcolor: destaque ? 'rgba(247,134,30,.2)' : c.azulClaro,
                color: destaque ? c.laranjaTexto : c.cinza,
                flex: 'none',
              }}
            >
              {badge}
            </Box>
          </Box>
          <Typography sx={{ fontSize: 12, color: c.muted, lineHeight: 1.35, mt: 0.25 }}>{desc}</Typography>
        </Box>
      </Box>
      <PwaIconChevronRight size={16} />
    </ButtonBase>
  );
}

const ABAS_ROUTES = new Set(['/', '/mapa', '/lista', '/contribuir', '/perfil']);