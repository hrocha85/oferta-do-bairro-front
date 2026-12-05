import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Icon } from './ui';
import { c, sh } from '../theme';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstalarPwaBanner({ modo = 'banner' }: { modo?: 'banner' | 'perfil' }) {
  const [promptInstalacao, setPromptInstalacao] = useState<BeforeInstallPromptEvent | null>(null);
  const [jaInstalado, setJaInstalado] = useState(false);
  const [dispensado, setDispensado] = useState(false);
  const [modalIosAberto, setModalIosAberto] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // 1. Checa se já está em modo standalone
    const standaloneMatch = window.matchMedia('(display-mode: standalone)').matches;
    const navigatorStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standaloneMatch || navigatorStandalone) {
      setJaInstalado(true);
      return;
    }

    // 2. Checa se o usuário já dispensou nesta sessão (apenas para modo banner)
    if (modo === 'banner' && sessionStorage.getItem('pwa_banner_dispensado') === 'true') {
      setDispensado(true);
    }

    // 3. Detecta iOS Safari
    const ua = window.navigator.userAgent.toLowerCase();
    const detectIos = /iphone|ipad|ipod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIos(detectIos);

    // 4. Captura evento beforeinstallprompt (Android / Chrome / Edge)
    const handler = (e: Event) => {
      e.preventDefault();
      setPromptInstalacao(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [modo]);

  const handleInstalar = async () => {
    if (promptInstalacao) {
      await promptInstalacao.prompt();
      const choice = await promptInstalacao.userChoice;
      if (choice.outcome === 'accepted') {
        setJaInstalado(true);
      }
      setPromptInstalacao(null);
    } else if (isIos) {
      setModalIosAberto(true);
    } else {
      // Fallback amigável se o navegador não emitir o evento
      setModalIosAberto(true);
    }
  };

  const handleDispensar = () => {
    setDispensado(true);
    sessionStorage.setItem('pwa_banner_dispensado', 'true');
  };

  // Se já estiver instalado em tela cheia (standalone)
  if (jaInstalado) {
    if (modo === 'perfil') {
      return (
        <Box sx={{ mt: 2, p: 2, bgcolor: c.azulClaro, borderRadius: '16px', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ color: c.verde, display: 'flex' }}><Icon name="check" size={24} /></Box>
          <Typography sx={{ fontWeight: 700, fontSize: 17, color: c.azulNoite }}>
            Aplicativo instalado neste aparelho!
          </Typography>
        </Box>
      );
    }
    return null;
  }

  // Se o usuário dispensou o banner da Home
  if (modo === 'banner' && dispensado) {
    return null;
  }

  // Renderização no perfil: botão fixo de fácil acesso
  if (modo === 'perfil') {
    return (
      <Box sx={{ mt: 2 }}>
        <Button
          variant="contained"
          color="secondary"
          fullWidth
          onClick={handleInstalar}
          sx={{
            minHeight: 56,
            fontSize: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
          }}
        >
          <Icon name="phone" size={24} /> Instalar aplicativo no celular
        </Button>

        {/* Modal de instruções para iOS ou outros navegadores */}
        <Dialog open={modalIosAberto} onClose={() => setModalIosAberto(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 800, fontSize: 20, color: c.azulNoite }}>
            Como adicionar à tela inicial
          </DialogTitle>
          <DialogContent>
            {isIos ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
                <Typography sx={{ fontSize: 17 }}>
                  <b>1.</b> Toque no botão de <b>Compartilhar</b> (ícone de quadrado com seta para cima) na barra inferior do Safari.
                </Typography>
                <Typography sx={{ fontSize: 17 }}>
                  <b>2.</b> Role as opções para cima e toque em <b>&quot;Adicionar à Tela de Início&quot;</b>.
                </Typography>
                <Typography sx={{ fontSize: 17 }}>
                  <b>3.</b> Toque em <b>Adicionar</b> no canto superior direito. Pronto!
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
                <Typography sx={{ fontSize: 17 }}>
                  <b>1.</b> Toque no botão de menu (os <b>três pontinhos</b>) no canto do seu navegador.
                </Typography>
                <Typography sx={{ fontSize: 17 }}>
                  <b>2.</b> Selecione a opção <b>&quot;Instalar aplicativo&quot;</b> ou <b>&quot;Adicionar à tela inicial&quot;</b>.
                </Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button variant="contained" size="compact" fullWidth onClick={() => setModalIosAberto(false)}>
              Entendi
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  }

  // Renderização padrão na Home: Card amigável
  return (
    <>
      <Box
        sx={{
          mt: '12px',
          mb: '12px',
          p: '14px',
          borderRadius: '18px',
          background: `linear-gradient(180deg, #fff8eb, ${c.paper2})`,
          boxShadow: sh.card,
          border: `1.5px solid rgba(247, 134, 30, 0.45)`,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          position: 'relative',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ color: c.laranjaTexto, display: 'flex' }}>
              <Icon name="phone" size={26} />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 19, color: c.azulNoite }}>
              Instale no seu telefone
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={handleDispensar}
            aria-label="Lembrar mais tarde"
            sx={{ color: c.cinza, p: '4px' }}
          >
            <Icon name="x" size={20} />
          </IconButton>
        </Box>

        <Typography sx={{ fontSize: 16, color: c.grafite, lineHeight: 1.3 }}>
          Fica mais rápido abrir as ofertas da sua vizinhança direto pelo ícone, sem precisar abrir o navegador!
        </Typography>

        <Box sx={{ display: 'flex', gap: '8px', mt: '2px' }}>
          <Button
            variant="contained"
            color="secondary"
            fullWidth
            onClick={handleInstalar}
            sx={{
              minHeight: 52,
              fontSize: 17,
              fontWeight: 700,
            }}
          >
            Instalar agora
          </Button>
          <Button
            variant="text"
            onClick={handleDispensar}
            sx={{
              color: c.grafite,
              fontSize: 15,
              fontWeight: 600,
              minWidth: 80,
              px: 1,
            }}
          >
            Depois
          </Button>
        </Box>
      </Box>

      {/* Modal de instruções para iOS Safari ou quando o navegador requer manual */}
      <Dialog open={modalIosAberto} onClose={() => setModalIosAberto(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, fontSize: 20, color: c.azulNoite }}>
          Como adicionar à tela inicial
        </DialogTitle>
        <DialogContent>
          {isIos ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
              <Typography sx={{ fontSize: 17 }}>
                <b>1.</b> Toque no botão de <b>Compartilhar</b> (ícone com uma setinha para cima) na barra inferior do Safari.
              </Typography>
              <Typography sx={{ fontSize: 17 }}>
                <b>2.</b> Escolha a opção <b>&quot;Adicionar à Tela de Início&quot;</b>.
              </Typography>
              <Typography sx={{ fontSize: 17 }}>
                <b>3.</b> Toque em <b>Adicionar</b>. O ícone aparecerá junto aos seus outros aplicativos!
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
              <Typography sx={{ fontSize: 17 }}>
                <b>1.</b> Toque no menu (os <b>três pontinhos</b>) no topo do seu navegador.
              </Typography>
              <Typography sx={{ fontSize: 17 }}>
                <b>2.</b> Escolha <b>&quot;Instalar aplicativo&quot;</b> ou <b>&quot;Adicionar à tela inicial&quot;</b>.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="contained" size="compact" fullWidth onClick={() => setModalIosAberto(false)}>
            Entendi
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
