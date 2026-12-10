import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FAMILIAS } from '../data/catalogo'
import { obtenerOfertas } from '../services/ofertas'
import { MODALIDADES, ICONO_MODALIDAD, formatearRenta, formatearFecha } from '../lib/ofertas'

const SIN_FILTROS = { q: '', familia: '', ubicacion: '', modalidad: '' }

function Ofertas() {
  const [ofertas, setOfertas] = useState([])
  const [ubicaciones, setUbicaciones] = useState([])
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  // Las ubicaciones del filtro salen de todas las ofertas publicadas.
  useEffect(() => {
    obtenerOfertas()
      .then((todas) => setUbicaciones([...new Set(todas.map((o) => o.ubicacion))].sort()))
      .catch(() => setUbicaciones([]))
  }, [])

  // Espera a que la persona deje de escribir antes de buscar.
  useEffect(() => {
    const pausa = setTimeout(() => {
      setCargando(true)
      obtenerOfertas(filtros)
        .then((lista) => { setOfertas(lista); setError(null) })
        .catch((err) => setError(err.message))
        .finally(() => setCargando(false))
    }, 300)
    return () => clearTimeout(pausa)
  }, [filtros])

  const cambiar = (e) => setFiltros((previos) => ({ ...previos, [e.target.name]: e.target.value }))
  const hayFiltros = Object.values(filtros).some(Boolean)

  return (
    <>
      <section className="portada">
        <span className="portada-etiqueta">Ofertas laborales</span>
        <h1 className="portada-titulo">Crece con nosotros en el sur de Chile</h1>
        <p className="portada-texto">
          Revisa los cargos disponibles y postula en minutos, sin crear una cuenta.
        </p>
      </section>

      <div className="filtros-ofertas">
        <div className="buscador">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            name="q" className="campo-input" value={filtros.q} onChange={cambiar}
            placeholder="Busca por cargo o palabra clave" aria-label="Buscar ofertas"
          />
        </div>
        <select name="familia" className="campo-input" value={filtros.familia} onChange={cambiar} aria-label="Familia de cargo">
          <option value="">Todas las familias</option>
          {FAMILIAS.map((f) => <option key={f.id} value={f.nombre}>{f.nombre}</option>)}
        </select>
        <select name="ubicacion" className="campo-input" value={filtros.ubicacion} onChange={cambiar} aria-label="Ubicación">
          <option value="">Todas las ubicaciones</option>
          {ubicaciones.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select name="modalidad" className="campo-input" value={filtros.modalidad} onChange={cambiar} aria-label="Modalidad">
          <option value="">Todas las modalidades</option>
          {MODALIDADES.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <p className="subtitulo m-0" aria-live="polite">
          {cargando ? 'Buscando ofertas…' : `${ofertas.length} ${ofertas.length === 1 ? 'oferta disponible' : 'ofertas disponibles'}`}
        </p>
        {hayFiltros && (
          <button type="button" className="btn-cancelar" onClick={() => setFiltros(SIN_FILTROS)}>
            Limpiar filtros
          </button>
        )}
      </div>

      {error && <div className="mensaje-error mb-3">{error}</div>}

      {!cargando && !error && ofertas.length === 0 && (
        <div className="bloque text-center py-5">
          <i className="bi bi-inbox fs-2 d-block mb-2 text-secondary" aria-hidden="true" />
          <p className="subtitulo m-0">No hay ofertas que coincidan con tu búsqueda.</p>
        </div>
      )}

      <div className="row g-3">
        {ofertas.map((o) => (
          <div key={o.id} className="col-12 col-md-6 col-xl-4">
            <Link to={`/ofertas/${o.id}`} className="oferta">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <span className="pill pill-ext">{o.familiaCargo}</span>
                <span className="oferta-codigo">{o.codigo}</span>
              </div>
              <h2 className="oferta-cargo">{o.cargo}</h2>
              <ul className="oferta-datos">
                <li><i className="bi bi-geo-alt" aria-hidden="true" />{o.ubicacion}</li>
                <li><i className={`bi ${ICONO_MODALIDAD[o.modalidad]}`} aria-hidden="true" />{o.modalidad}</li>
                <li><i className="bi bi-people" aria-hidden="true" />{o.vacantes} {o.vacantes === 1 ? 'vacante' : 'vacantes'}</li>
                <li><i className="bi bi-cash-coin" aria-hidden="true" />{formatearRenta(o.rentaBruta)}</li>
              </ul>
              <div className="oferta-pie">
                <span>Postula hasta el {formatearFecha(o.fechaCierre)}</span>
                <span className="oferta-ver">Ver oferta <i className="bi bi-arrow-right" aria-hidden="true" /></span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </>
  )
}

export default Ofertas