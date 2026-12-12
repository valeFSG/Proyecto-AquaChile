import { useState, useEffect, useCallback } from 'react'
import { useSesion } from '../context/sesion'
import {
  listarOfertas, crearOferta, editarOferta, eliminarOferta, cambiarEstadoOferta, listarPostulaciones,
  cambiarEstadoPostulacion, derivarPostulacion,
} from '../services/gestionOfertas'
import {
  ESTADOS_OFERTA, ESTADO_OFERTA, ESTADO_POSTULACION, accionesDeOferta, formatearFecha, formatearRenta,
} from '../lib/ofertas'
import FormularioOferta from '../components/FormularioOferta'

function GestionOfertas() {
  const { usuario } = useSesion()
  const [ofertas, setOfertas] = useState([])
  const [filtro, setFiltro] = useState('')
  const [elegidaId, setElegidaId] = useState(null)
  const [postulaciones, setPostulaciones] = useState([])
  const [creando, setCreando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [error, setError] = useState(null)

  const cargarOfertas = useCallback(
    () => listarOfertas().then(setOfertas).catch((err) => setError(err.message)),
    [],
  )
  const cargarPostulaciones = useCallback(
    (id) => listarPostulaciones(id).then(setPostulaciones).catch((err) => setError(err.message)),
    [],
  )

  useEffect(() => { cargarOfertas() }, [cargarOfertas])

  const elegida = ofertas.find((o) => o.id === elegidaId) ?? null
  const visibles = filtro ? ofertas.filter((o) => o.estado === filtro) : ofertas

  const elegir = (oferta) => {
    setElegidaId(oferta.id)
    setEditando(false)
    setConfirmarBorrado(false)
    setPostulaciones([])
    setAviso(null)
    setError(null)
    cargarPostulaciones(oferta.id)
  }

  // Envuelve cada acción: bloquea los botones, muestra el resultado y recarga los datos.
  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      setAviso(mensaje)
      await cargarOfertas()
      if (elegidaId) await cargarPostulaciones(elegidaId)
      return true
    } catch (err) {
      setAviso(null)
      setError(err.message)
      return false
    } finally {
      setOcupado(false)
    }
  }

  const guardarOferta = async (datos) => {
    const nueva = await crearOferta(datos)
    setCreando(false)
    await cargarOfertas()
    elegir(nueva)
    setAviso(`Oferta ${nueva.codigo} creada en borrador.`)
  }

  const guardarCambios = async (datos) => {
    await editarOferta(elegida.id, datos)
    setEditando(false)
    await cargarOfertas()
    setAviso(`Se guardaron los cambios de ${elegida.codigo}.`)
  }

  const borrarOferta = async () => {
    const { codigo } = elegida
    setConfirmarBorrado(false)
    const eliminada = await ejecutar(() => eliminarOferta(elegida.id), `La oferta ${codigo} se eliminó.`)
    if (eliminada) setElegidaId(null)
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="titulo">Ofertas laborales</h1>
          <p className="subtitulo">Crea y publica ofertas, y revisa quién postuló a cada una</p>
        </div>
        {!creando && (
          <button type="button" className="btn btn-nuevo" onClick={() => setCreando(true)}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" /> Nueva oferta
          </button>
        )}
      </div>

      {creando && <FormularioOferta onGuardar={guardarOferta} onCancelar={() => setCreando(false)} />}

      {aviso && <div className="aviso-ok mb-3" role="status"><i className="bi bi-check-circle me-2" aria-hidden="true" />{aviso}</div>}
      {error && <div className="mensaje-error mb-3">{error}</div>}

      <div className="pasos mb-3" role="group" aria-label="Filtrar por estado">
        {['', ...ESTADOS_OFERTA].map((estado) => (
          <button key={estado || 'todas'} type="button" className={`paso ${filtro === estado ? 'activo' : ''}`} onClick={() => setFiltro(estado)}>
            {estado || 'Todas'} ({estado ? ofertas.filter((o) => o.estado === estado).length : ofertas.length})
          </button>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="lista-ofertas">
            {visibles.length === 0 && <p className="subtitulo">No hay ofertas en este estado.</p>}
            {visibles.map((o) => (
              <button
                key={o.id} type="button" onClick={() => elegir(o)}
                className={`oferta-item ${o.id === elegidaId ? 'activa' : ''}`}
              >
                <span className="d-flex justify-content-between gap-2">
                  <span className="oferta-codigo">{o.codigo}</span>
                  <span className={`pill ${ESTADO_OFERTA[o.estado]}`}>{o.estado}</span>
                </span>
                <span className="oferta-item-cargo">{o.cargo}</span>
                <span className="oferta-item-datos">{o.familiaCargo} · {o.ubicacion} · {o.modalidad}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="col-12 col-lg-7">
          {!elegida ? (
            <div className="bloque text-center py-5 subtitulo">
              <i className="bi bi-hand-index d-block fs-3 mb-2" aria-hidden="true" />
              Elige una oferta para ver su detalle y sus postulaciones.
            </div>
          ) : editando ? (
            <FormularioOferta key={elegida.id} oferta={elegida} onGuardar={guardarCambios} onCancelar={() => setEditando(false)} />
          ) : (
            <>
              <section className="bloque mb-3">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <span className="oferta-codigo">{elegida.codigo}</span>
                    <h2 className="titulo fs-5 mt-1">{elegida.cargo}</h2>
                  </div>
                  <span className={`pill ${ESTADO_OFERTA[elegida.estado]}`}>{elegida.estado}</span>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6 col-md-4"><div className="dato-label">Familia</div><div className="dato-valor">{elegida.familiaCargo}</div></div>
                  <div className="col-6 col-md-4"><div className="dato-label">Ubicación</div><div className="dato-valor">{elegida.ubicacion}</div></div>
                  <div className="col-6 col-md-4"><div className="dato-label">Modalidad</div><div className="dato-valor">{elegida.modalidad}</div></div>
                  <div className="col-6 col-md-4"><div className="dato-label">Vacantes</div><div className="dato-valor">{elegida.vacantes}</div></div>
                  <div className="col-6 col-md-4"><div className="dato-label">Renta</div><div className="dato-valor">{formatearRenta(elegida.rentaBruta)}</div></div>
                  <div className="col-6 col-md-4"><div className="dato-label">Cierre</div><div className="dato-valor">{formatearFecha(elegida.fechaCierre)}</div></div>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {accionesDeOferta(elegida.estado).map((a) => (
                    <button
                      key={a.estado} type="button" disabled={ocupado}
                      className={a.estado === 'Publicada' ? 'btn btn-nuevo' : a.estado === 'Cerrada' ? 'btn-descartar' : 'btn-cancelar'}
                      onClick={() => ejecutar(() => cambiarEstadoOferta(elegida.id, a.estado), `La oferta quedó ${a.estado.toLowerCase()}.`)}
                    >
                      <i className={`bi ${a.icono} me-1`} aria-hidden="true" />{a.texto}
                    </button>
                  ))}
                  {elegida.estado !== 'Cerrada' && (
                    <button type="button" className="btn-cancelar" disabled={ocupado} onClick={() => setEditando(true)}>
                      <i className="bi bi-pencil me-1" aria-hidden="true" />Editar
                    </button>
                  )}
                  {elegida.estado === 'Borrador' && !confirmarBorrado && (
                    <button type="button" className="btn-descartar" disabled={ocupado} onClick={() => setConfirmarBorrado(true)}>
                      <i className="bi bi-trash me-1" aria-hidden="true" />Eliminar
                    </button>
                  )}
                  {elegida.estado === 'Cerrada' && <span className="subtitulo">Una oferta cerrada ya no cambia de estado ni se edita.</span>}
                </div>
                {confirmarBorrado && (
                  <div className="confirmar-borrado mt-3" role="alert">
                    <span>¿Eliminar {elegida.codigo}? Esta acción no se puede deshacer.</span>
                    <span className="d-flex gap-2">
                      <button type="button" className="btn-cancelar py-1" onClick={() => setConfirmarBorrado(false)}>No</button>
                      <button type="button" className="btn-descartar py-1" disabled={ocupado} onClick={borrarOferta}>Sí, eliminar</button>
                    </span>
                  </div>
                )}
              </section>

              <section className="bloque">
                <h2 className="bloque-titulo">
                  <i className="bi bi-person-lines-fill" aria-hidden="true" />
                  Postulaciones ({postulaciones.length})
                </h2>
                {postulaciones.length === 0 && <p className="subtitulo m-0">Todavía nadie postula a esta oferta.</p>}
                {postulaciones.map((p) => {
                  const cerrada = p.estado === 'Derivada a evaluación' || p.estado === 'Descartada'
                  return (
                    <div key={p.id} className="postulacion-fila">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <div className="fw-semibold">{p.nombre}</div>
                          <div className="subtitulo">{p.correo} · {p.telefono || 'sin teléfono'}</div>
                          <div className="subtitulo">{p.codigo} · {formatearFecha(p.creadaEl)}</div>
                        </div>
                        <span className={`pill ${ESTADO_POSTULACION[p.estado]}`}>{p.estado}</span>
                      </div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                        {p.carpetaUrl ? (
                          <a href={p.carpetaUrl} target="_blank" rel="noreferrer" className="enlace-carpeta">
                            <i className="bi bi-folder2-open me-1" aria-hidden="true" />Carpeta en Drive
                          </a>
                        ) : (
                          <span className="subtitulo"><i className="bi bi-folder-x me-1" aria-hidden="true" />Sin carpeta</span>
                        )}
                        {!cerrada && (
                          <span className="ms-auto d-flex flex-wrap gap-2">
                            {p.estado === 'Recibida' && (
                              <button type="button" className="btn-restaurar" disabled={ocupado}
                                onClick={() => ejecutar(() => cambiarEstadoPostulacion(p.id, 'En revisión'), `${p.codigo} quedó en revisión.`)}>
                                En revisión
                              </button>
                            )}
                            <button type="button" className="btn-restaurar" disabled={ocupado}
                              onClick={() => ejecutar(() => derivarPostulacion(p, elegida, usuario.nombre), `${p.codigo} se derivó a evaluación: ya aparece en el Dashboard.`)}>
                              Derivar a evaluación
                            </button>
                            <button type="button" className="btn-descartar py-1 px-2" disabled={ocupado}
                              onClick={() => ejecutar(() => cambiarEstadoPostulacion(p.id, 'Descartada'), `${p.codigo} quedó descartada.`)}>
                              Descartar
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </section>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export default GestionOfertas