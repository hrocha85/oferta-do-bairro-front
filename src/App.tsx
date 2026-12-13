import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './screens/Home';
import { EsqueletoDetalhe, EsqueletoMercado } from './components/EsqueletoTelas';

// Telas secundárias em chunks separados: a Home (rota inicial) carrega e executa menos JS.
const telas = {
  Onboarding: () => import('./screens/Onboarding'),
  Mapa: () => import('./screens/Mapa'),
  Detalhe: () => import('./screens/Detalhe'),
  Lista: () => import('./screens/Lista'),
  Contribuir: () => import('./screens/Contribuir'),
  Perfil: () => import('./screens/Perfil'),
  Mercado: () => import('./screens/Mercado'),
  Colaborador: () => import('./screens/Colaborador'),
  Termos: () => import('./screens/Termos'),
  Privacidade: () => import('./screens/Privacidade'),
  FaleConosco: () => import('./screens/FaleConosco'),
  SouLojista: () => import('./screens/SouLojista'),
  Sobre: () => import('./screens/Sobre'),
};
const Onboarding = lazy(telas.Onboarding);
const Mapa = lazy(telas.Mapa);
const Detalhe = lazy(telas.Detalhe);
const Lista = lazy(telas.Lista);
const Contribuir = lazy(telas.Contribuir);
const Perfil = lazy(telas.Perfil);
const Mercado = lazy(telas.Mercado);
const Colaborador = lazy(telas.Colaborador);
const Termos = lazy(telas.Termos);
const Privacidade = lazy(telas.Privacidade);
const FaleConosco = lazy(telas.FaleConosco);
const SouLojista = lazy(telas.SouLojista);
const Sobre = lazy(telas.Sobre);

/** Depois que a tela inicial assenta, baixa as outras telas em segundo plano para a navegação ser instantânea. */
function usePrecarregarTelas() {
  useEffect(() => {
    const carregar = () => { for (const f of Object.values(telas)) void f().catch(() => {}); };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(carregar, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(carregar, 2500);
    return () => window.clearTimeout(id);
  }, []);
}

export default function App() {
  usePrecarregarTelas();
  return (
    <Suspense fallback={null}>
    <Routes>
      <Route path="/boas-vindas" element={<Onboarding />} />
      <Route path="/" element={<Home />} />
      <Route path="/mapa" element={<Mapa />} />
      <Route path="/oferta/:id" element={<Suspense fallback={<EsqueletoDetalhe />}><Detalhe /></Suspense>} />
      <Route path="/lista" element={<Lista />} />
      <Route path="/contribuir" element={<Contribuir />} />
      <Route path="/perfil" element={<Perfil />} />
      <Route path="/mercado/:id" element={<Suspense fallback={<EsqueletoMercado />}><Mercado /></Suspense>} />
      <Route path="/colaborador/:id" element={<Colaborador />} />
      <Route path="/termos" element={<Termos />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/fale-conosco" element={<FaleConosco />} />
      <Route path="/sou-lojista" element={<SouLojista />} />
      <Route path="/sobre" element={<Sobre />} />
      <Route path="/rapido" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
