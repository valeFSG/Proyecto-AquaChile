import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { consultarPostulacion } from '../services/ofertas'
import { ESTADO_POSTULACION, formatearFecha } from '../lib/ofertas'

function ConsultaPostulacion() {
  const [parametros, setParametros] = useSearchParams()
  const buscado = parametros.get('codigo') ?? ''
  const [codigo, setCodigo] = useState(buscado)
  const [vacio, setVacio] = useState(false)
  const [consulta, setConsulta] = useState({ resultado: null, error: null, codigo: '' })

  // El código vive en la dirección (?codigo=...), así el enlace de la confirmación funciona directo.
  useEffect(() => {
    if (!buscado) return
    consultarPostulacion(buscado)
      .then((resultado) => setConsulta({ resultado, error: null, codigo: buscado }))
      .catch((err) => setConsulta({ resultado: null, error: err.message, codigo: buscado }))
  }, [buscado])

  const buscando = Boolean(buscado) && consulta.codigo !== buscado
  const { resultado, error } = consulta.codigo === buscado ? consulta : { resultado: null, error: null }
  const enviar = (e) => {
    e.preventDefault()
    const limpio = codigo.trim().toUpperCase()
    setVacio(!limpio)
    if (limpio) setParametros({ codigo: limpio })
  }

  return (
    <div className="consulta">
      <h1 className="titulo mb-1">Consulta tu postulación</h1>
      <p className="subtitulo mb-4">Ingresa el código que recibiste al postular, por ejemplo PA-2026-0001.</p>

      <form className="d-flex gap-2 mb-3" onSubmit={enviar} noValidate>
        <input
          className="campo-input" value={codigo} onChange={(e) => setCodigo(e.target.value)}
          placeholder="PA-2026-0001" aria-label="Código de postulación"
        />
        <button type="submit" className="btn btn-nuevo text-nowrap" disabled={buscando}>
          {buscando ? 'Buscando…' : 'Consultar'}
        </button>
      </form>

      {vacio && <div className="mensaje-error">Escribe el código que recibiste al postular.</div>}
      {!vacio && error && <div className="mensaje-error">{error}</div>}

      {!vacio && resultado && (
        <section className="bloque" aria-live="polite">
          <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
            <div>
              <div className="dato-label">Código</div>
              <div className="postulacion-codigo">{resultado.codigo}</div>
            </div>
            <span className={`pill ${ESTADO_POSTULACION[resultado.estado] ?? 'pill-ext'}`}>{resultado.estado}</span>
          </div>
          <div className="row g-3">
            <div className="col-sm-7">
              <div className="dato-label">Cargo</div>
              <div>{resultado.cargo}</div>
            </div>
            <div className="col-sm-5">
              <div className="dato-label">Fecha de postulación</div>
              <div>{formatearFecha(resultado.fecha)}</div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default ConsultaPostulacion