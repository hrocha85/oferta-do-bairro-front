/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_ISO__: string;
declare const __GITHUB_SHA__: string;

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_API_CATALOGO?: string;
  readonly VITE_API_FORMULARIOS?: string;
  readonly VITE_FLAGS_URL?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_CONTATO_EMAIL?: string;
  readonly VITE_CONTATO_WHATSAPP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}