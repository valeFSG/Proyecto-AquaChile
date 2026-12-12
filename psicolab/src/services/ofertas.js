import { pedir } from './peticion'
import * as prueba from './ofertasPrueba'

// Mientras la API de ofertas no esté en main, el portal usa datos de prueba.
// Cuando Vale la suba, se cambia a false y las vistas siguen iguales.
export const USAR_DATOS_PRUEBA = false

const api = {
  obtenerOfertas(filtros = {}) {
    const query = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor)).toString()
    return pedir(`/publico/ofertas${query ? `?${query}` : ''}`, undefined, 'No se pudieron cargar las ofertas.')
  },
  obtenerOferta(id) {
    return pedir(`/publico/ofertas/${id}`, undefined, 'Esta oferta no existe o ya no está publicada.')
  },
  postular(id, { nombre, correo, telefono, cv }) {
    const datos = new FormData()
    datos.append('nombre', nombre)
    datos.append('correo', correo)
    datos.append('telefono', telefono)
    datos.append('cv', cv)
    return pedir(`/publico/ofertas/${id}/postulaciones`, { method: 'POST', body: datos }, 'No se pudo enviar la postulación.')
  },
  consultarPostulacion(codigo) {
    return pedir(`/publico/postulaciones/${encodeURIComponent(codigo.trim().toUpperCase())}`, undefined,
      'No encontramos una postulación con ese código.')
  },
}

const fuente = USAR_DATOS_PRUEBA ? prueba : api

export const obtenerOfertas = (filtros) => fuente.obtenerOfertas(filtros)
export const obtenerOferta = (id) => fuente.obtenerOferta(id)
export const postular = (id, datos) => fuente.postular(id, datos)
export const consultarPostulacion = (codigo) => fuente.consultarPostulacion(codigo)