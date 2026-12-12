import { useState } from 'react'

const MAX_MB = 10
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TELEFONO = /^\+?[\d\s]{8,16}$/

function validar({ nombre, correo, telefono, cv, acepta }) {
  const errores = {}
  if (nombre.trim().length < 3) errores.nombre = 'Escribe tu nombre completo.'
  if (!correo.trim()) errores.correo = 'Escribe tu correo.'
  else if (!CORREO.test(correo.trim())) errores.correo = 'El correo no es válido.'
  if (!telefono.trim()) errores.telefono = 'Escribe tu teléfono.'
  else if (!TELEFONO.test(telefono.trim())) errores.telefono = 'Usa solo números, por ejemplo +56 9 1234 5678.'
  if (!cv) errores.cv = 'Adjunta tu CV.'
  else if (!cv.name.toLowerCase().endsWith('.pdf')) errores.cv = 'El CV debe ser un archivo PDF.'
  else if (cv.size > MAX_MB * 1024 * 1024) errores.cv = `El CV no puede pesar más de ${MAX_MB} MB.`
  if (!acepta) errores.acepta = 'Debes aceptar para enviar tu postulación.'
  return errores
}

function FormularioPostulacion({ onPostular }) {
  const [datos, setDatos] = useState({ nombre: '', correo: '', telefono: '', cv: null, acepta: false })
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [errorServidor, setErrorServidor] = useState(null)

  const cambiar = (e) => {
    const { name, value, type, checked, files } = e.target
    setDatos((previos) => ({ ...previos, [name]: type === 'checkbox' ? checked : type === 'file' ? files[0] ?? null : value }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar(datos)
    setErrores(encontrados)
    setErrorServidor(null)
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    try {
      await onPostular({
        nombre: datos.nombre.trim(),
        correo: datos.correo.trim(),
        telefono: datos.telefono.trim(),
        cv: datos.cv,
      })
    } catch (err) {
      setErrorServidor(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const campo = (name, etiqueta, props = {}) => (
    <div className="mb-3">
      <label className="campo-label" htmlFor={`post-${name}`}>{etiqueta}</label>
      <input id={`post-${name}`} name={name} className="campo-input" value={datos[name]} onChange={cambiar} {...props} />
      {errores[name] && <span className="campo-error">{errores[name]}</span>}
    </div>
  )

  return (
    <form onSubmit={enviar} noValidate>
      {campo('nombre', 'Nombre completo', { autoComplete: 'name' })}
      {campo('correo', 'Correo electrónico', { type: 'email', autoComplete: 'email', placeholder: 'nombre@correo.cl' })}
      {campo('telefono', 'Teléfono', { type: 'tel', autoComplete: 'tel', placeholder: '+56 9 1234 5678' })}

      <div className="mb-3">
        <label className="campo-label" htmlFor="post-cv">Curriculum vitae (PDF, máximo {MAX_MB} MB)</label>
        <input id="post-cv" name="cv" type="file" accept=".pdf" className="campo-input" onChange={cambiar} />
        {errores.cv && <span className="campo-error">{errores.cv}</span>}
      </div>

      <div className="form-check mb-3">
        <input id="post-acepta" name="acepta" type="checkbox" className="form-check-input" checked={datos.acepta} onChange={cambiar} />
        <label className="form-check-label campo-ayuda mt-0" htmlFor="post-acepta">
          Acepto que AquaChile use mis datos solo para este proceso de selección.
        </label>
        {errores.acepta && <span className="campo-error">{errores.acepta}</span>}
      </div>

      {errorServidor && <div className="mensaje-error mb-3">{errorServidor}</div>}

      <button type="submit" className="btn btn-nuevo w-100" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar postulación'}
      </button>
    </form>
  )
}

export default FormularioPostulacion