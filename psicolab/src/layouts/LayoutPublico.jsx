import { NavLink, Link, Outlet } from 'react-router-dom'
import logo from '../assets/logo-aquachile-blanco.png'

// Marco de las páginas públicas: sin menú lateral y sin pedir sesión.
function LayoutPublico() {
  return (
    <div className="publico">
      <header className="publico-barra">
        <div className="publico-barra-interior">
          <Link to="/ofertas" className="publico-logo">
            <img src={logo} alt="AquaChile" />
            <span>Trabaja con nosotros</span>
          </Link>
          <nav className="publico-menu">
            <NavLink to="/ofertas" className={({ isActive }) => (isActive ? 'activo' : '')}>
              <i className="bi bi-briefcase" aria-hidden="true" />
              <span>Ofertas</span>
            </NavLink>
            <NavLink to="/postulacion" className={({ isActive }) => (isActive ? 'activo' : '')}>
              <i className="bi bi-search" aria-hidden="true" />
              <span>Mi postulación</span>
            </NavLink>
            <Link to="/login" className="publico-acceso">
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
              <span>Acceso equipo</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="publico-contenido">
        <div className="pagina">
          <Outlet />
        </div>
      </main>

      <footer className="publico-pie">
        AquaChile · Reclutamiento y Selección · Los datos de este portal son ficticios.
      </footer>
    </div>
  )
}

export default LayoutPublico