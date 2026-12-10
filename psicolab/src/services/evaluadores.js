import { pedir } from './peticion'

export function obtenerEvaluadores() {
  return pedir('/evaluadores', undefined, 'No se pudieron cargar los evaluadores.')
}