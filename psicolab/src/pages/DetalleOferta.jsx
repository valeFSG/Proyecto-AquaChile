import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obtenerOferta, postular } from '../services/ofertas'
import { ICONO_MODALIDAD, formatearRenta, formatearFecha } from '../lib/ofertas'
import FormularioPostulacion from '../components/FormularioPostulacion'

function Lista({ titulo, icono, items }) {
  if (!items?.length) return null
  return (
    <section className="bloque mb-3">
      <h2 className="bloque-titulo">
        <i className={`bi ${icono}`} aria-hidden="true" />
        {titulo}
      </h2>
      <ul className="oferta-lista">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  )
}

function DetalleOferta() {
  const { id } = useParams()
  const [oferta, setOferta] = useState(null)
  const [error, setError] = useState(null)
  const [enviada, setEnviada] = useState(null)

  useEffect(() => {
    obtenerOferta(id).then(setOferta).catch((err) => setError(err.message))
  }, [id])

  const enviar = async (datos) => setEnviada(await postular(id, datos))

  if (error) {
    return (
      <div className="bloque text-center py-5">
        <i className="bi bi-exclamation-circle fs-2 d-block mb-2 text-secondary" aria-hidden="true" />
        <p className="subtitulo mb-3">{error}</p>
        <Link to="/ofertas" className="btn btn-nuevo">Ver otras ofertas</Link>
      </div>
    )
  }

  if (!oferta) return <p className="subtitulo text-center py-5">Cargando oferta…</p>

  const datos = [
    ['bi-geo-alt', 'Ubicación', oferta.ubicacion],
    [ICONO_MODALIDAD[oferta.modalidad], 'Modalidad', oferta.modalidad],
    ['bi-people', 'Vacantes', oferta.vacantes],
    ['bi-cash-coin', 'Renta', formatearRenta(oferta.rentaBruta)],
    ['bi-calendar-check', 'Publicada', formatearFecha(oferta.fechaPublicacion)],
    ['bi-calendar-x', 'Cierre', formatearFecha(oferta.fechaCierre)],
  ]

  return (
    <>
      <Link to="/ofertas" className="btn-volver">
        <i className="bi bi-arrow-left" aria-hidden="true" /> Volver a las ofertas
      </Link>

      <div className="d-flex flex-wrap align-items-center gap-2 mt-3 mb-1">
        <span className="pill pill-ext">{oferta.familiaCargo}</span>
        <span className="oferta-codigo">{oferta.codigo}</span>
      </div>
      <h1 className="titulo mb-4">{oferta.cargo}</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <section className="bloque mb-3">
            <h2 className="bloque-titulo">
              <i className="bi bi-info-circle" aria-hidden="true" />
              Sobre el cargo
            </h2>
            <p className="oferta-descripcion">{oferta.descripcion}</p>
          </section>
          <Lista titulo="Funciones" icono="bi-list-check" items={oferta.funciones} />
          <Lista titulo="Requisitos" icono="bi-mortarboard" items={oferta.requisitos} />
          <Lista titulo="Beneficios" icono="bi-gift" items={oferta.beneficios} />
        </div>

        <div className="col-12 col-lg-5">
          <div className="postular-caja">
            <dl className="oferta-ficha">
              {datos.map(([icono, etiqueta, valor]) => (
                <div key={etiqueta}>
                  <dt><i className={`bi ${icono}`} aria-hidden="true" />{etiqueta}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>

            {enviada ? (
              <div className="postulacion-lista" role="status">
                <i className="bi bi-check-circle" aria-hidden="true" />
                <h2>¡Postulación enviada!</h2>
                <p>{enviada.mensaje}</p>
                <span className="postulacion-codigo">{enviada.codigo}</span>
                <Link to={`/postulacion?codigo=${enviada.codigo}`} className="btn-cancelar d-inline-block mt-3">
                  Consultar el estado
                </Link>
              </div>
            ) : (
              <>
                <h2 className="bloque-titulo">
                  <i className="bi bi-send" aria-hidden="true" />
                  Postula a este cargo
                </h2>
                <p className="subtitulo mb-3">No necesitas crear una cuenta.</p>
                <FormularioPostulacion onPostular={enviar} />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default DetalleOferta