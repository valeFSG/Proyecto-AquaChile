import { Routes, Route } from 'react-router-dom'
import LayoutPrincipal from './layouts/LayoutPrincipal'
import LayoutPublico from './layouts/LayoutPublico'
import RutaProtegida from './components/RutaProtegida'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Candidatos from './pages/Candidatos'
import Solicitar from './pages/Solicitar'
import Informes from './pages/Informes'
import Indicadores from './pages/Indicadores'
import Ofertas from './pages/Ofertas'
import DetalleOferta from './pages/DetalleOferta'
import ConsultaPostulacion from './pages/ConsultaPostulacion'
import GestionOfertas from './pages/GestionOfertas'
import { ACCIONES } from './lib/sesion'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<LayoutPublico />}>
        <Route path="/ofertas" element={<Ofertas />} />
        <Route path="/ofertas/:id" element={<DetalleOferta />} />
        <Route path="/postulacion" element={<ConsultaPostulacion />} />
      </Route>
      <Route
        element={
          <RutaProtegida>
            <LayoutPrincipal />
          </RutaProtegida>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/candidatos" element={<Candidatos />} />
        <Route path="/informes" element={<Informes />} />
        <Route
          path="/indicadores"
          element={
            <RutaProtegida permiso={ACCIONES.VER_INDICADORES}>
              <Indicadores />
            </RutaProtegida>
          }
        />
        <Route
          path="/gestion-ofertas"
          element={
            <RutaProtegida permiso={ACCIONES.GESTIONAR_OFERTAS}>
              <GestionOfertas />
            </RutaProtegida>
          }
        />
        <Route
          path="/solicitar"
          element={
            <RutaProtegida permiso={ACCIONES.CREAR_SOLICITUD}>
              <Solicitar />
            </RutaProtegida>
          }
        />
      </Route>
    </Routes>
  )
}

export default App