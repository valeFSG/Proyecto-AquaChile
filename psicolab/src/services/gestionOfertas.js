import { pedir, conJson } from './peticion'
import { crearSolicitud } from './solicitudes'

// Endpoints internos de ofertas: todos exigen sesión, y los que cambian algo, rol Analista.
export function listarOfertas(estado = '') {
  return pedir(`/ofertas${estado ? `?estado=${encodeURIComponent(estado)}` : ''}`, undefined,
    'No se pudieron cargar las ofertas.')
}

export function crearOferta(datos) {
  return pedir('/ofertas', conJson('POST', datos), 'No se pudo crear la oferta.')
}

export function editarOferta(id, datos) {
  return pedir(`/ofertas/${id}`, conJson('PATCH', datos), 'No se pudo guardar la oferta.')
}

export function eliminarOferta(id) {
  return pedir(`/ofertas/${id}`, { method: 'DELETE' }, 'No se pudo eliminar la oferta.')
}

export function cambiarEstadoOferta(id, estado) {
  return pedir(`/ofertas/${id}/estado`, conJson('PATCH', { estado }), 'No se pudo cambiar el estado.')
}

export function listarPostulaciones(ofertaId) {
  return pedir(`/ofertas/${ofertaId}/postulaciones`, undefined, 'No se pudieron cargar las postulaciones.')
}

export function cambiarEstadoPostulacion(id, estado) {
  return pedir(`/postulaciones/${id}`, conJson('PATCH', { estado }), 'No se pudo actualizar la postulación.')
}

// Derivar son dos llamadas: crear la solicitud de evaluación y enganchar la postulación a ella.
export async function derivarPostulacion(postulacion, oferta, analista) {
  const solicitud = await crearSolicitud({
    tipo: 'Externo',
    nombre: postulacion.nombre,
    correo: postulacion.correo,
    telefono: postulacion.telefono,
    cargo: oferta.cargo,
    familiaCargo: oferta.familiaCargo,
    analista,
    nombreCv: postulacion.nombreCv,
  })
  return pedir(
    `/postulaciones/${postulacion.id}`,
    conJson('PATCH', { estado: 'Derivada a evaluación', solicitudId: solicitud.id }),
    'La solicitud se creó, pero no se pudo marcar la postulación como derivada.',
  )
}