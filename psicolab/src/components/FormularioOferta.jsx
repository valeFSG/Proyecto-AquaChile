import { useState } from 'react'
import { FAMILIAS } from '../data/catalogo'
import { MODALIDADES, lineas } from '../lib/ofertas'

const VACIO = {
  cargo: '', familiaCargo: '', ubicacion: '', modalidad: '', vacantes: '1', rentaBruta: '',
  fechaCierre: '', descripcion: '', requisitos: '', funciones: '', beneficios: '',
}

// Pasa una oferta guardada al formato del formulario (las listas, una por línea).
const aFormulario = (oferta) => ({
  ...VACIO,
  ...Object.fromEntries(Object.keys(VACIO).map((campo) => [campo, oferta[campo] ?? ''])),
  vacantes: String(oferta.vacantes ?? 1),
  rentaBruta: oferta.rentaBruta == null ? '' : String(oferta.rentaBruta),
  fechaCierre: oferta.fechaCierre ?? '',
  requisitos: (oferta.requisitos ?? []).join('\n'),
  funciones: (oferta.funciones ?? []).join('\n'),
  beneficios: (oferta.beneficios ?? []).join('\n'),
})

function validar(d) {
  const errores = {}
  if (!d.cargo.trim()) errores.cargo = 'Escribe el cargo.'
  if (!d.familiaCargo) errores.familiaCargo = 'Elige la familia de cargo.'
  if (!d.ubicacion.trim()) errores.ubicacion = 'Escribe la ubicación.'
  if (!d.modalidad) errores.modalidad = 'Elige la modalidad.'
  if (!(Number(d.vacantes) >= 1)) errores.vacantes = 'Debe haber al menos una vacante.'
  if (d.rentaBruta && !(Number(d.rentaBruta) > 0)) errores.rentaBruta = 'La renta debe ser un número mayor a cero.'
  return errores
}

// Sirve para crear (nace en Borrador) y para editar una oferta existente (recibe "oferta").
function FormularioOferta({ oferta = null, onGuardar, onCancelar }) {
  const editando = Boolean(oferta)
  const [datos, setDatos] = useState(() => (editando ? aFormulario(oferta) : VACIO))
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [errorServidor, setErrorServidor] = useState(null)

  const cambiar = (e) => setDatos((previos) => ({ ...previos, [e.target.name]: e.target.value }))

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar(datos)
    setErrores(encontrados)
    setErrorServidor(null)
    if (Object.keys(encontrados).length > 0) return

    setGuardando(true)
    try {
      await onGuardar({
        cargo: datos.cargo.trim(),
        familiaCargo: datos.familiaCargo,
        ubicacion: datos.ubicacion.trim(),
        modalidad: datos.modalidad,
        vacantes: Number(datos.vacantes),
        rentaBruta: datos.rentaBruta ? Number(datos.rentaBruta) : null,
        fechaCierre: datos.fechaCierre || null,
        descripcion: datos.descripcion.trim(),
        requisitos: lineas(datos.requisitos),
        funciones: lineas(datos.funciones),
        beneficios: lineas(datos.beneficios),
      })
    } catch (err) {
      setErrorServidor(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const error = (campo) => errores[campo] && <span className="campo-error">{errores[campo]}</span>

  return (
    <form className="bloque mb-4" onSubmit={enviar} noValidate>
      <h2 className="bloque-titulo">
        <i className={`bi ${editando ? 'bi-pencil-square' : 'bi-file-earmark-plus'}`} aria-hidden="true" />
        {editando ? `Editar ${oferta.codigo}` : 'Nueva oferta'}
      </h2>

      <div className="row g-3">
        <div className="col-md-6">
          <label className="campo-label" htmlFor="of-cargo">Cargo</label>
          <input id="of-cargo" name="cargo" className="campo-input" value={datos.cargo} onChange={cambiar} />
          {error('cargo')}
        </div>
        <div className="col-md-6">
          <label className="campo-label" htmlFor="of-familia">Familia de cargo</label>
          <select id="of-familia" name="familiaCargo" className="campo-input" value={datos.familiaCargo} onChange={cambiar}>
            <option value="">Elige una familia</option>
            {FAMILIAS.map((f) => <option key={f.id} value={f.nombre}>{f.nombre}</option>)}
          </select>
          {error('familiaCargo')}
        </div>
        <div className="col-md-4">
          <label className="campo-label" htmlFor="of-ubicacion">Ubicación</label>
          <input id="of-ubicacion" name="ubicacion" className="campo-input" value={datos.ubicacion} onChange={cambiar} placeholder="Puerto Montt" />
          {error('ubicacion')}
        </div>
        <div className="col-md-4">
          <label className="campo-label" htmlFor="of-modalidad">Modalidad</label>
          <select id="of-modalidad" name="modalidad" className="campo-input" value={datos.modalidad} onChange={cambiar}>
            <option value="">Elige una modalidad</option>
            {MODALIDADES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          {error('modalidad')}
        </div>
        <div className="col-md-4">
          <label className="campo-label" htmlFor="of-vacantes">Vacantes</label>
          <input id="of-vacantes" name="vacantes" type="number" min="1" className="campo-input" value={datos.vacantes} onChange={cambiar} />
          {error('vacantes')}
        </div>
        <div className="col-md-6">
          <label className="campo-label" htmlFor="of-renta">Renta bruta <span className="campo-opcional">opcional</span></label>
          <input id="of-renta" name="rentaBruta" type="number" min="0" className="campo-input" value={datos.rentaBruta} onChange={cambiar} placeholder="Vacía = A convenir" />
          {error('rentaBruta')}
        </div>
        <div className="col-md-6">
          <label className="campo-label" htmlFor="of-cierre">Fecha de cierre <span className="campo-opcional">opcional</span></label>
          <input id="of-cierre" name="fechaCierre" type="date" className="campo-input" value={datos.fechaCierre} onChange={cambiar} />
        </div>
        <div className="col-12">
          <label className="campo-label" htmlFor="of-descripcion">Descripción</label>
          <textarea id="of-descripcion" name="descripcion" className="campo-input campo-area" value={datos.descripcion} onChange={cambiar} />
        </div>
        {[['requisitos', 'Requisitos'], ['funciones', 'Funciones'], ['beneficios', 'Beneficios']].map(([campo, etiqueta]) => (
          <div key={campo} className="col-md-4">
            <label className="campo-label" htmlFor={`of-${campo}`}>{etiqueta} <span className="campo-opcional">uno por línea</span></label>
            <textarea id={`of-${campo}`} name={campo} className="campo-input campo-area" value={datos[campo]} onChange={cambiar} />
          </div>
        ))}
      </div>

      {errorServidor && <div className="mensaje-error mt-3">{errorServidor}</div>}

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" className="btn-cancelar" onClick={onCancelar} disabled={guardando}>Cancelar</button>
        <button type="submit" className="btn btn-nuevo" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar como borrador'}
        </button>
      </div>
    </form>
  )
}

export default FormularioOferta