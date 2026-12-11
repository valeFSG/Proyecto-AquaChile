import { NavLink } from 'react-router-dom'
import { useSesion } from '../context/sesion'
import { ACCIONES } from '../lib/sesion'
import logo from '../assets/logo-aquachile-blanco.png'
import isotipo from '../assets/isotipo-blanco.png'

const ENLACES = [
  { to: '/', texto: 'Dashboard', icono: 'bi-kanban', exacto: true },
  { to: '/candidatos', texto: 'Candidatos', icono: 'bi-people' },
  { to: '/solicitar', texto: 'Solicitar', icono: 'bi-plus-circle', permiso: ACCIONES.CREAR_SOLICITUD },
  { to: '/informes', texto: 'Informes', icono: 'bi-file-earmark-text' },
  { to: '/gestion-ofertas', texto: 'Ofertas', icono: 'bi-megaphone', permiso: ACCIONES.GESTIONAR_OFERTAS },
  { to: '/indicadores', texto: 'Indicadores', icono: 'bi-bar-chart', permiso: ACCIONES.VER_INDICADORES },
]

function Enlaces({ enlaces }) {
  return enlaces.map((enlace) => (
    <NavLink
      key={enlace.to}
      to={enlace.to}
      end={enlace.exacto}
      className={({ isActive }) => (isActive ? 'activo' : '')}
    >
      <i className={`bi ${enlace.icono} menu-icono`} aria-hidden="true" />
      {enlace.texto}
    </NavLink>
  ))
}

function BarraLateral() {
  const { usuario, puede, cerrarSesion } = useSesion()
  const visibles = ENLACES.filter((enlace) => !enlace.permiso || puede(enlace.permiso))

  return (
    <>
      <header className="superior">
        <div className="superior-fila">
          <img src={isotipo} alt="AquaChile" className="superior-isotipo" />
          <span className="superior-titulo">Psicolaboral</span>
          {usuario && (
            <button type="button" className="btn-salir ms-auto mt-0" onClick={cerrarSesion}>
              Salir
            </button>
          )}
        </div>
        <nav className="menu menu-horizontal">
          <Enlaces enlaces={visibles} />
        </nav>
      </header>

      <aside className="lateral">
        <div className="logo">
          <img src={logo} alt="AquaChile" className="logo-img" />
          <small className="logo-sub">Evaluación psicolaboral</small>
        </div>

        <nav className="menu">
          <Enlaces enlaces={visibles} />
        </nav>

        {usuario && (
          <div className="usuario-actual">
            {usuario.nombre}
            <small>{usuario.rol}</small>
            <button type="button" className="btn-salir" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        )}
      </aside>
    </>
  )
}

export default BarraLateral