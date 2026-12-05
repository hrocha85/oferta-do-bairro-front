/** Textos de instalação PWA (sem i18n). */
export const PWA_TEXTOS = {
  installTitle: 'Instalar aplicativo',
  installButton: 'Instalar app',
  dismiss: 'Dispensar',
  iosGuideTitle: 'Como instalar no seu celular',
  iosGuideStep1Title: 'Toque em Compartilhar',
  iosGuideStep1Desc: 'No menu inferior do Safari, toque no ícone de compartilhamento.',
  iosGuideStep2Title: 'Adicionar à Tela de Início',
  iosGuideStep2Desc: "Role as opções para baixo e selecione 'Adicionar à Tela de Início'.",
  iosGuideStep3Title: 'Confirme em Adicionar',
  iosGuideStep3Desc: "Toque em 'Adicionar' no canto superior direito para fixar o ícone na tela inicial.",
  iosGuideGotIt: 'Entendi',
  modalTitle: 'Como você deseja instalar?',
  optionPwaTitle: 'Instalar Web App (PWA)',
  optionPwaDesc: 'Acesso rápido e leve direto pelo seu navegador',
  optionPwaBadge: 'Recomendado',
  optionAppleTitle: 'Instalar pela Apple (iOS)',
  optionAppleDesc: 'Para iPhone e iPad na App Store',
  optionAndroidTitle: 'Instalar no Android',
  optionAndroidDesc: 'Para smartphones Android na Google Play',
  soon: 'Em breve',
  storeComingSoonAppleTitle: 'Em breve na App Store!',
  storeComingSoonAppleDesc:
    'O aplicativo nativo para iOS está em fase final de homologação. Enquanto isso, você já pode instalar a versão Web App direto pelo Safari.',
  storeComingSoonAndroidTitle: 'Em breve na Google Play!',
  storeComingSoonAndroidDesc:
    'O aplicativo nativo para Android está em fase final de publicação. Enquanto isso, você já pode instalar a versão Web App direto pelo Chrome.',
  installWebVersion: 'Instalar versão Web App agora',
  understood: 'Entendido',
  otherOptionsButton: 'Outras opções de instalação',
  tutorialBadgeIos: 'iPhone / iPad (Safari)',
  tutorialBadgeAndroid: 'Android (Navegador)',
  tutorialBadgeDesktop: 'Computador (Desktop)',
  tutorialTitleIos: 'Como instalar no seu iPhone ou iPad',
  tutorialTitleAndroid: 'Como instalar no seu Android',
  tutorialTitleDesktop: 'Como instalar no seu computador',
  androidGuideStep1Title: 'Abra o menu do navegador',
  androidGuideStep1Desc: 'Toque no ícone de três pontos no canto superior direito da tela.',
  androidGuideStep2Title: 'Instalar aplicativo',
  androidGuideStep2Desc: "Selecione a opção 'Instalar app' ou 'Adicionar à tela inicial'.",
  androidGuideStep3Title: 'Confirme a instalação',
  androidGuideStep3Desc: 'Confirme no aviso para criar o atalho do Oferta do Bairro no seu celular.',
  desktopGuideStep1Title: 'Ícone na barra de endereço',
  desktopGuideStep1Desc: 'Clique no ícone de instalação na barra de navegação ou abra o menu do navegador.',
  desktopGuideStep2Title: 'Instalar aplicativo',
  desktopGuideStep2Desc: "Selecione 'Instalar Oferta do Bairro' para fixar o aplicativo no computador.",
  desktopGuideStep3Title: 'Janela própria e independente',
  desktopGuideStep3Desc: 'O aplicativo abrirá direto sem barras de navegador, mais rápido e seguro.',
  otherDownloadOptions: 'Outras opções de download',
  installNow: 'Instalar agora',
  backToTutorial: 'Voltar ao tutorial',
  perfilButton: 'Instalar aplicativo no celular',
  perfilInstalado: 'Aplicativo instalado neste aparelho!',
} as const;

export const PWA_DISMISS_KEY = 'oferta-do-bairro:pwa.install.dismissed';
export const PWA_INSTALL_EVENT = 'oferta:pwa-install';

export function abrirInstalacaoPwa() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(PWA_INSTALL_EVENT));
}