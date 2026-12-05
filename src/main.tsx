import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/caveat/latin-500.css';
import '@fontsource/caveat/latin-600.css';
import '@fontsource/caveat/latin-700.css';
import './theme/theme.css';
import './skeuo.css';
import { theme } from './theme';
import { FeatureFlagsProvider } from './config/useFeatureFlag';
import { AppProvider } from './data/store';
import { GeolocalizacaoProvider } from './data/geolocalizacao';
import { AuthProvider } from './auth/AuthContext';
import { ConviteCompartilharProvider } from './components/ConviteCompartilhar';
import App from './App';
import { ListaAnimacaoProvider } from './lista/ListaAnimacaoContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <FeatureFlagsProvider>
        <GeolocalizacaoProvider>
          <AppProvider>
            <ListaAnimacaoProvider>
              <ConviteCompartilharProvider>
                <AuthProvider>
                  <App />
                </AuthProvider>
              </ConviteCompartilharProvider>
            </ListaAnimacaoProvider>
          </AppProvider>
        </GeolocalizacaoProvider>
        </FeatureFlagsProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
