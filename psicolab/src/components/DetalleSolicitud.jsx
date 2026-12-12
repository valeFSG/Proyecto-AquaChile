import { useState } from 'react'
import FormularioEntrevista from './FormularioEntrevista'
import InformeIA from './InformeIA'
import { planificarCarpeta } from '../lib/carpeta'
import { valorar } from '../lib/valoracion'
import { ETAPAS, TIPOS, CATEGORIAS } from '../data/solicitudes'
import { FAMILIAS, cargosDe } from '../data/catalogo'
import { COMPETENCIAS, NIVELES, NIVELES_NEGATIVOS } from '../data/competencias'

const SIGUIENTE_ETAPA = {
  [ETAPAS.RECIBIDA]: ETAPAS.AGENDADA,
  [ETAPAS.AGENDADA]: ETAPAS.REALIZADA,
  [ETAPAS.REALIZADA]: ETAPAS.ENVIADA,
  [ETAPAS.ENVIADA]: ETAPAS.JEFATURA,
  [ETAPAS.JEFATURA]: ETAPAS.CONTRATACION,
}
const ORDEN_ETAPAS = Object.values(ETAPAS)

// El informe solo tiene sentido una vez realizada la entrevista.
const puedeInformar = (etapa) =>
  ORDEN_ETAPAS.indexOf(etapa) >= ORDEN_ETAPAS.indexOf(ETAPAS.REALIZADA)
// La fecha llega como '2026-11-20 15:00:00'; se muestra sin los segundos.
const fechaHora = (valor) => String(valor).slice(0, 16).replace(' ', ' · ')

// La entrevista se guarda como un solo texto: se separa para precargar el
// formulario de reprogramación con lo que ya estaba agendado.
const valoresDeLaEntrevista = (solicitud) => {
  const [fecha, hora] = String(solicitud.fechaEntrevista ?? '').replace(' ', 'T').split('T')
  return {
    fecha: fecha ?? '',
    hora: (hora ?? '').slice(0, 5),
    duracionMin: 60,
    entrevistador: solicitud.entrevistador ?? '',
  }
}

function DetalleSolicitud({
  solicitud,
  onCerrar,
  onAvanzar,
  onAgendar,
  onRedactarInforme,
  onSubirInforme,
  onDescartar,
  onGuardarEvaluacion,
  onGuardarDatos,
  evaluadores = [],
  puedeEditar = true,
  puedeMover = true,
  puedeEvaluar = true,
}) {
  const [guardando, setGuardando] = useState(false)
  const [errorEval, setErrorEval] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [editando, setEditando] = useState(false)
  const [errorDatos, setErrorDatos] = useState(null)
  const [datos, setDatos] = useState(null)
  const [agendando, setAgendando] = useState(false)
  const [reprogramando, setReprogramando] = useState(false)
  const [evaluacion, setEvaluacion] = useState({
    fechaEvaluacion: solicitud.fechaEvaluacion ?? '',
    categoria: solicitud.categoria ?? '',
    observaciones: solicitud.observaciones ?? '',
  })

  const [niveles, setNiveles] = useState(() => Object.fromEntries(
    (solicitud.competencias ?? []).map((c) => [
      c.competencia, { nivel: c.nivel, justificacion: c.justificacion ?? '' },
    ]),
  ))

  const { nombre: nombreCarpeta, archivos } = planificarCarpeta(solicitud)
  const nombresCompetencias = COMPETENCIAS[solicitud.familiaCargo] ?? []

  const candidato = solicitud.candidato
  const esInterno = candidato?.tipo === TIPOS.INTERNO
  const siguiente = SIGUIENTE_ETAPA[solicitud.etapa]
  const valoracion = valorar(solicitud.competencias)

  function cambiarEval(evento) {
    const { name, value } = evento.target
    setEvaluacion((previos) => ({ ...previos, [name]: value }))
  }

  function cambiarNivel(competencia, campo, valor) {
    setNiveles((previos) => ({
      ...previos,
      [competencia]: { nivel: '', justificacion: '', ...previos[competencia], [campo]: valor },
    }))
  }

  function cambiarDato(evento) {
    const { name, value } = evento.target
    setDatos((previos) => ({ ...previos, [name]: value }))
  }

  async function accion(fn) {
    setGuardando(true)
    try {
      await fn()
    } finally {
      setGuardando(false)
    }
  }

  function abrirEdicion() {
    setDatos({
      nombre: candidato?.nombre ?? '',
      correo: candidato?.correo ?? '',
      telefono: candidato?.telefono ?? '',
      areaActual: candidato?.areaActual ?? '',
      cargoActual: candidato?.cargoActual ?? '',
      antiguedadAnios: candidato?.antiguedadAnios ?? '',
      cargo: solicitud.cargo,
      familiaCargo: solicitud.familiaCargo,
      analista: solicitud.analista,
    })
    setErrorDatos(null)
    setMensaje(null)
    setEditando(true)
  }

  async function guardarDatos() {
    if (!datos.nombre.trim()) {
      setErrorDatos('El nombre es obligatorio.')
      return
    }
    if (!datos.correo.includes('@')) {
      setErrorDatos('El correo no es válido.')
      return
    }
    if (!datos.cargo.trim()) {
      setErrorDatos('El cargo es obligatorio.')
      return
    }

    const datosCandidato = {
      nombre: datos.nombre,
      correo: datos.correo,
      telefono: datos.telefono,
    }

    if (esInterno) {
      datosCandidato.areaActual = datos.areaActual
      datosCandidato.cargoActual = datos.cargoActual
      datosCandidato.antiguedadAnios = Number(datos.antiguedadAnios) || 0
    }

    const datosSolicitud = {
      cargo: datos.cargo,
      familiaCargo: datos.familiaCargo,
      analista: datos.analista,
    }

    setErrorDatos(null)
    setGuardando(true)
    try {
      await onGuardarDatos(datosCandidato, datosSolicitud)
      setEditando(false)
      setMensaje('Datos actualizados.')
    } catch (err) {
      setErrorDatos(err.message)
    } finally {
      setGuardando(false)
    }
  }

  async function guardarEvaluacion() {
    setMensaje(null)

    if (!evaluacion.categoria) {
      setErrorEval('Elige una categoría.')
      return
    }
    if (!evaluacion.fechaEvaluacion) {
      setErrorEval('Indica la fecha de la evaluación.')
      return
    }

    const competencias = nombresCompetencias.map((nombre) => ({
      competencia: nombre,
      nivel: niveles[nombre]?.nivel ?? '',
      justificacion: (niveles[nombre]?.justificacion ?? '').trim(),
    }))

    const sinNivel = competencias.find((c) => !c.nivel)
    if (sinNivel) {
      setErrorEval(`Elige el nivel de "${sinNivel.competencia}".`)
      return
    }
    const sinJustificar = competencias.find(
      (c) => NIVELES_NEGATIVOS.includes(c.nivel) && !c.justificacion,
    )
    if (sinJustificar) {
      setErrorEval(`Justifica el nivel de "${sinJustificar.competencia}".`)
      return
    }

    setErrorEval(null)
    setGuardando(true)
    try {
      await onGuardarEvaluacion(solicitud.id, { ...evaluacion, competencias })
      setMensaje('Evaluación guardada.')
    } catch (err) {
      setErrorEval(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div>

      <button type="button" className="btn-volver" onClick={onCerrar}>
        ← Volver al dashboard
      </button>

      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mt-3 mb-4">
        <div>
          <h1 className="titulo">{candidato?.nombre ?? 'Sin candidato'}</h1>
          <p className="subtitulo">
            Postula a {solicitud.cargo} · {solicitud.familiaCargo}
          </p>
        </div>
        <span className={esInterno ? 'pill pill-int' : 'pill pill-ext'}>
          {candidato?.tipo}
        </span>
      </div>

      {editando ? (
        <div className="bloque mb-3">
          <h2 className="bloque-titulo"><i className="bi bi-pencil-square" aria-hidden="true" />Editar datos</h2>

          <div className="row g-3">
            <div className="col-12 col-md-7">
              <label className="campo-label" htmlFor="nombre">Nombre completo</label>
              <input
                id="nombre" name="nombre" className="campo-input"
                value={datos.nombre} onChange={cambiarDato}
              />
            </div>

            <div className="col-12 col-md-5">
              <label className="campo-label" htmlFor="correo">Correo</label>
              <input
                id="correo" name="correo" type="email" className="campo-input"
                value={datos.correo} onChange={cambiarDato}
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="campo-label" htmlFor="telefono">Teléfono</label>
              <input
                id="telefono" name="telefono" className="campo-input"
                value={datos.telefono} onChange={cambiarDato}
              />
            </div>

            {esInterno && (
              <>
                <div className="col-12 col-md-4">
                  <label className="campo-label" htmlFor="areaActual">Área actual</label>
                  <input
                    id="areaActual" name="areaActual" className="campo-input"
                    value={datos.areaActual} onChange={cambiarDato}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="campo-label" htmlFor="cargoActual">Cargo actual</label>
                  <input
                    id="cargoActual" name="cargoActual" className="campo-input"
                    value={datos.cargoActual} onChange={cambiarDato}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="campo-label" htmlFor="antiguedadAnios">Antigüedad</label>
                  <input
                    id="antiguedadAnios" name="antiguedadAnios" type="number" min="0"
                    className="campo-input"
                    value={datos.antiguedadAnios} onChange={cambiarDato}
                  />
                </div>
              </>
            )}

            <div className="col-12 col-md-4">
              <label className="campo-label" htmlFor="familiaCargo">Familia de cargo</label>
              <select
                id="familiaCargo" name="familiaCargo" className="campo-input"
                value={datos.familiaCargo} onChange={cambiarDato}
              >
                {FAMILIAS.map((familia) => (
                  <option key={familia.id} value={familia.nombre}>{familia.nombre}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label className="campo-label" htmlFor="cargo">Cargo al que postula</label>
              <select
                id="cargo" name="cargo" className="campo-input"
                value={datos.cargo} onChange={cambiarDato}
              >
                {!cargosDe(datos.familiaCargo).includes(datos.cargo) && (
                  <option value={datos.cargo}>{datos.cargo}</option>
                )}
                {cargosDe(datos.familiaCargo).map((cargo) => (
                  <option key={cargo} value={cargo}>{cargo}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label className="campo-label" htmlFor="analista">Analista</label>
              <input
                id="analista" name="analista" className="campo-input"
                value={datos.analista} onChange={cambiarDato}
              />
            </div>
          </div>

          {errorDatos && <span className="campo-error d-block mt-2">{errorDatos}</span>}

          <div className="d-flex justify-content-end gap-2 mt-3">
            <button
              type="button"
              className="btn-cancelar"
              disabled={guardando}
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-nuevo"
              disabled={guardando}
              onClick={guardarDatos}
            >
              Guardar cambios
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="bloque mb-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <h2 className="bloque-titulo mb-0"><i className="bi bi-person-vcard" aria-hidden="true" />Datos del candidato</h2>
              {puedeEditar && (
                <button type="button" className="btn-restaurar" onClick={abrirEdicion}>
                  Editar
                </button>
              )}
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <div className="dato-label">Correo</div>
                <div className="dato-valor">{candidato?.correo || '—'}</div>
              </div>
              <div className="col-12 col-md-6">
                <div className="dato-label">Teléfono</div>
                <div className="dato-valor">{candidato?.telefono || '—'}</div>
              </div>
            </div>

            {esInterno && (
              <div className="row g-3 mt-1 pt-3" style={{ borderTop: '1px solid var(--linea)' }}>
                <div className="col-6 col-md-4">
                  <div className="dato-label">Área actual</div>
                  <div className="dato-valor">{candidato.areaActual}</div>
                </div>
                <div className="col-6 col-md-5">
                  <div className="dato-label">Cargo actual</div>
                  <div className="dato-valor">{candidato.cargoActual}</div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="dato-label">Antigüedad</div>
                  <div className="dato-valor">{candidato.antiguedadAnios} años</div>
                </div>
              </div>
            )}
          </div>

          <div className="bloque mb-3">
            <h2 className="bloque-titulo"><i className="bi bi-briefcase" aria-hidden="true" />Datos de la solicitud</h2>
            <div className="row g-3">
              <div className="col-6 col-md-4">
                <div className="dato-label">Solicitó</div>
                <div className="dato-valor">{solicitud.analista}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="dato-label">Fecha de solicitud</div>
                <div className="dato-valor">{solicitud.fechaSolicitud}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="dato-label">Etapa</div>
                <div className="dato-valor">{solicitud.etapa}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {valoracion && (
        <div className="bloque mb-4">
          <h2 className="bloque-titulo"><i className="bi bi-clipboard-data" aria-hidden="true" />Resultado de la evaluación</h2>

          <div className="d-flex align-items-baseline gap-3 mb-3">
            <span className="valoracion-cifra">{valoracion.porcentaje}%</span>
            <span className="dato-valor">{solicitud.categoria ?? 'Sin categoría asignada'}</span>
          </div>

          <div className="barra-valoracion">
            <span style={{ width: `${valoracion.porcentaje}%` }} />
          </div>

          <p className="campo-ayuda mt-3 mb-0">
            Promedio de los {valoracion.evaluadas} niveles asignados por la
            profesional evaluadora. No lo calcula la inteligencia artificial.
          </p>
        </div>
      )}
            {puedeEvaluar && (
        <div className="bloque mb-3">
          <h2 className="bloque-titulo"><i className="bi bi-clipboard-check" aria-hidden="true" />Evaluación psicolaboral</h2>

          <fieldset className="row g-3">
            <div className="col-12 col-md-4">
              <label className="campo-label" htmlFor="fechaEvaluacion">
                Fecha de evaluación
              </label>
              <input
                id="fechaEvaluacion"
                name="fechaEvaluacion"
                type="date"
                className="campo-input"
                value={evaluacion.fechaEvaluacion}
                onChange={cambiarEval}
              />
            </div>

            <div className="col-12 col-md-8">
              <label className="campo-label" htmlFor="categoria">
                Categoría del evaluado
              </label>
              <select
                id="categoria"
                name="categoria"
                className="campo-input"
                value={evaluacion.categoria}
                onChange={cambiarEval}
              >
                <option value="">Sin evaluar</option>
                {Object.values(CATEGORIAS).map((opcion) => (
                  <option key={opcion} value={opcion}>{opcion}</option>
                ))}
              </select>
            </div>

            <div className="col-12">
              <span className="campo-label d-block mb-2">
                Competencias · {solicitud.familiaCargo}
              </span>
              <div className="competencias">
                {nombresCompetencias.map((nombre, i) => {
                  const valor = niveles[nombre] ?? { nivel: '', justificacion: '' }
                  const negativo = NIVELES_NEGATIVOS.includes(valor.nivel)

                  return (
                    <div
                      key={nombre}
                      className={negativo ? 'competencia competencia-alerta' : 'competencia'}
                    >
                      <div className="competencia-fila">
                        <label className="competencia-nombre" htmlFor={`nivel-${i}`}>
                          {nombre}
                        </label>
                        <select
                          id={`nivel-${i}`}
                          className="campo-input competencia-nivel"
                          value={valor.nivel}
                          onChange={(e) => cambiarNivel(nombre, 'nivel', e.target.value)}
                        >
                          <option value="">Elegir nivel</option>
                          {NIVELES.map((nivel) => (
                            <option key={nivel} value={nivel}>{nivel}</option>
                          ))}
                        </select>
                      </div>

                      {negativo && (
                        <textarea
                          aria-label={`Justificación de ${nombre}`}
                          className="campo-input mt-2"
                          rows="2"
                          value={valor.justificacion}
                          onChange={(e) => cambiarNivel(nombre, 'justificacion', e.target.value)}
                          placeholder="¿Por qué este nivel? Es obligatorio."
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="col-12">
              <label className="campo-label" htmlFor="observaciones">
                Notas de la entrevista
              </label>
              <textarea
                id="observaciones"
                name="observaciones"
                className="campo-input campo-area"
                rows="4"
                value={evaluacion.observaciones}
                onChange={cambiarEval}
                placeholder="Lo que observaste durante la entrevista. Es la base para redactar el informe."
              />
            </div>
          </fieldset>

          {errorEval && <span className="campo-error d-block mt-2">{errorEval}</span>}
          {mensaje && <span className="campo-ayuda d-block mt-2">{mensaje}</span>}

          <div className="d-flex justify-content-end mt-3">
            <button
              type="button"
              className="btn btn-nuevo"
              disabled={guardando}
              onClick={guardarEvaluacion}
            >
              Guardar evaluación
            </button>
          </div>
        </div>
      )}

          {puedeEvaluar && puedeInformar(solicitud.etapa) && (
        <InformeIA
          solicitud={solicitud}
          onRedactar={onRedactarInforme}
          onSubir={onSubirInforme}
        />
      )}
      <div className="bloque mb-4">
        <h2 className="bloque-titulo"><i className="bi bi-folder2-open" aria-hidden="true" />Carpeta en Drive</h2>

        {solicitud.carpetaUrl ? (
          <p className="ruta">
            <a
              className="enlace-carpeta"
              href={solicitud.carpetaUrl}
              target="_blank"
              rel="noreferrer"
            >
              {nombreCarpeta}
            </a>
          </p>
        ) : (
          <p className="ruta">Sin carpeta. Se crea al registrar la solicitud.</p>
        )}

        <p className="dato-label mb-2">Documentos que debe contener</p>

        <div className="archivos">
          {archivos.map((archivo) => (
            <div key={archivo.nombre} className="archivo">
              <span className="archivo-nombre">{archivo.nombre}</span>
              <span className="archivo-tipo">{archivo.tipo}</span>
              <span className="archivo-origen">{archivo.origen}</span>
            </div>
          ))}
        </div>
      </div>

      {solicitud.fechaEntrevista && (
        <div className="bloque mb-4">
          <h2 className="bloque-titulo"><i className="bi bi-calendar-event" aria-hidden="true" />Entrevista</h2>

          <div className="row g-3">
            <div className="col-6 col-md-4">
              <div className="dato-label">Fecha y hora</div>
              <div className="dato-valor">{fechaHora(solicitud.fechaEntrevista)}</div>
            </div>
            <div className="col-6 col-md-4">
              <div className="dato-label">Entrevistador</div>
              <div className="dato-valor">{solicitud.entrevistador ?? '—'}</div>
            </div>
          </div>

          {puedeMover && !reprogramando && (
            <button
              type="button"
              className="btn btn-nuevo mt-3"
              disabled={guardando}
              onClick={() => setReprogramando(true)}
            >
              <i className="bi bi-calendar2-check" aria-hidden="true" />
              {' '}Reprogramar entrevista
            </button>
          )}

          {solicitud.meetUrl && (
            <p className="ruta mt-3 mb-0">
              <a
                className="enlace-carpeta"
                href={solicitud.meetUrl}
                target="_blank"
                rel="noreferrer"
              >
                <i className="bi bi-camera-video" aria-hidden="true" />
                {' '}Entrar a la videollamada
              </a>
            </p>
          )}

          {solicitud.eventoUrl && (
            <p className="ruta mt-2 mb-0">
              <a
                className="enlace-carpeta"
                href={solicitud.eventoUrl}
                target="_blank"
                rel="noreferrer"
              >
                <i className="bi bi-calendar-event" aria-hidden="true" />
                {' '}Abrir el evento en Google Calendar
              </a>
            </p>
          )}
          </div>
          )}

      {agendando && (
        <FormularioEntrevista
          evaluadores={evaluadores}
          onCancelar={() => setAgendando(false)}
          onConfirmar={async (datosEntrevista) => {
            await onAgendar(solicitud.id, datosEntrevista)
            setAgendando(false)
          }}
        />
      )}

      {reprogramando && (
        <FormularioEntrevista
          reprogramando
          evaluadores={evaluadores}
          valoresIniciales={valoresDeLaEntrevista(solicitud)}
          onCancelar={() => setReprogramando(false)}
          onConfirmar={async (datosEntrevista) => {
            await onAgendar(solicitud.id, datosEntrevista)
            setReprogramando(false)
          }}
        />
      )}

      {puedeMover && !agendando && (
        <div className="d-flex gap-2 flex-wrap">
          {siguiente && (
            <button
              type="button"
              className="btn btn-nuevo"
              disabled={guardando}
              onClick={() =>
                siguiente === ETAPAS.AGENDADA
                  ? setAgendando(true)
                  : accion(() => onAvanzar(solicitud.id, siguiente))
              }
            >
              Avanzar a {siguiente}
            </button>
          )}
          <button
            type="button"
            className="btn-descartar"
            disabled={guardando}
            onClick={() => accion(() => onDescartar(solicitud.id))}
          >
            Descartar candidato
          </button>
        </div>
      )}
    </div>
  )
}

export default DetalleSolicitud