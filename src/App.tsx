import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './data/store';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Mapa from './screens/Mapa';
import Detalhe from './screens/Detalhe';
import Lista from './screens/Lista';
import Contribuir from './screens/Contribuir';
import Perfil from './screens/Perfil';
import Mercado from './screens/Mercado';

export default function App() {
  const { e } = useApp();
  const guard = (el: React.ReactElement) => (e.onboardingFeito ? el : <Navigate to="/boas-vindas" replace />);
  return (
    <Routes>
      <Route path="/boas-vindas" element={<Onboarding />} />
      <Route path="/" element={guard(<Home />)} />
      <Route path="/mapa" element={guard(<Mapa />)} />
      <Route path="/oferta/:id" element={guard(<Detalhe />)} />
      <Route path="/lista" element={guard(<Lista />)} />
      <Route path="/contribuir" element={guard(<Contribuir />)} />
      <Route path="/perfil" element={guard(<Perfil />)} />
      <Route path="/mercado/:id" element={guard(<Mercado />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
