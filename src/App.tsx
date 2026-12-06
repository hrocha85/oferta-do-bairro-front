import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Mapa from './screens/Mapa';
import Detalhe from './screens/Detalhe';
import Lista from './screens/Lista';
import Contribuir from './screens/Contribuir';
import Perfil from './screens/Perfil';
import Mercado from './screens/Mercado';
import Colaborador from './screens/Colaborador';
import Termos from './screens/Termos';
import Privacidade from './screens/Privacidade';
import FaleConosco from './screens/FaleConosco';
import SouLojista from './screens/SouLojista';
import Sobre from './screens/Sobre';

import { TelaAdminCarregando } from './admin/TelaAdminCarregando';

// Painel de administração: carregado só quando a rota /admin é aberta.
const PainelAdmin = lazy(() => import('./admin/PainelAdmin'));

export default function App() {
  return (
    <Routes>
      <Route path="/boas-vindas" element={<Onboarding />} />
      <Route path="/" element={<Home />} />
      <Route path="/mapa" element={<Mapa />} />
      <Route path="/oferta/:id" element={<Detalhe />} />
      <Route path="/lista" element={<Lista />} />
      <Route path="/contribuir" element={<Contribuir />} />
      <Route path="/perfil" element={<Perfil />} />
      <Route path="/mercado/:id" element={<Mercado />} />
      <Route path="/colaborador/:id" element={<Colaborador />} />
      <Route path="/termos" element={<Termos />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/fale-conosco" element={<FaleConosco />} />
      <Route path="/sou-lojista" element={<SouLojista />} />
      <Route path="/sobre" element={<Sobre />} />
      <Route path="/admin" element={<Suspense fallback={<TelaAdminCarregando />}><PainelAdmin /></Suspense>} />
      <Route path="/rapido" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
