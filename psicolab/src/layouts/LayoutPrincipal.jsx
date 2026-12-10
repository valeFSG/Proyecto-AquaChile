import { Outlet } from 'react-router-dom'
import BarraLateral from '../components/BarraLateral'

function LayoutPrincipal() {
  return (
    <div className="layout">
      <BarraLateral />
      <main className="contenido">
        <div className="pagina">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default LayoutPrincipal