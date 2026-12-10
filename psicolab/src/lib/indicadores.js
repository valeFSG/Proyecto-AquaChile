import { ETAPAS } from '../data/solicitudes'

// Días máximos que una solicitud puede esperar antes de contar como atrasada.
export const PLAZOS = { agendar: 7, informe: 5 }
export const SIN_ASIGNAR = 'Sin asignar'

const EN_EVALUACION = [ETAPAS.RECIBIDA, ETAPAS.AGENDADA, ETAPAS.REALIZADA]
const DIA = 24 * 60 * 60 * 1000

const diasDesde = (fecha, hoy) => Math.floor((hoy - new Date(fecha)) / DIA)
const evaluadorDe = (s) => s.entrevistador || SIN_ASIGNAR

// Devuelve { motivo, dias } si la solicitud está atrasada, o null si va al día.
export function retrasoDe(s, hoy = new Date()) {
  if (s.descartada) return null

  if (s.etapa === ETAPAS.RECIBIDA) {
    const dias = diasDesde(s.fechaSolicitud, hoy)
    return dias > PLAZOS.agendar ? { motivo: 'Entrevista sin agendar', dias } : null
  }
  if (s.etapa === ETAPAS.AGENDADA && s.fechaEntrevista) {
    const dias = diasDesde(s.fechaEntrevista, hoy)
    return dias > 0 ? { motivo: 'Entrevista pasada sin registrar', dias } : null
  }
  if (s.etapa === ETAPAS.REALIZADA && !s.categoria) {
    const dias = diasDesde(s.fechaEntrevista ?? s.fechaSolicitud, hoy)
    return dias > PLAZOS.informe ? { motivo: 'Informe pendiente', dias } : null
  }
  return null
}

export function filtrar(solicitudes, { familia = '', evaluador = '', periodo = 0 }, hoy = new Date()) {
  return solicitudes.filter(
    (s) =>
      (!familia || s.familiaCargo === familia) &&
      (!evaluador || evaluadorDe(s) === evaluador) &&
      (!periodo || diasDesde(s.fechaSolicitud, hoy) <= periodo),
  )
}

export function resumen(solicitudes, hoy = new Date()) {
  const activas = solicitudes.filter((s) => !s.descartada)
  return {
    total: solicitudes.length,
    enEvaluacion: activas.filter((s) => EN_EVALUACION.includes(s.etapa)).length,
    conInforme: solicitudes.filter((s) => s.categoria).length,
    atrasadas: activas.filter((s) => retrasoDe(s, hoy)).length,
  }
}

export function porEstado(solicitudes) {
  const activas = solicitudes.filter((s) => !s.descartada)
  return [
    ...Object.values(ETAPAS).map((etapa) => ({
      etiqueta: etapa,
      total: activas.filter((s) => s.etapa === etapa).length,
    })),
    { etiqueta: 'Descartadas', total: solicitudes.length - activas.length },
  ]
}

// Carga de trabajo de cada evaluador; incluye a los que hoy no tienen casos.
export function porEvaluador(solicitudes, nombres = [], hoy = new Date()) {
  const filas = new Map(
    nombres.map((nombre) => [nombre, { nombre, asignadas: 0, alDia: 0, atrasadas: 0, evaluadas: 0 }]),
  )

  for (const s of solicitudes) {
    const nombre = evaluadorDe(s)
    if (!filas.has(nombre)) filas.set(nombre, { nombre, asignadas: 0, alDia: 0, atrasadas: 0, evaluadas: 0 })
    const fila = filas.get(nombre)
    fila.asignadas += 1
    if (s.categoria) fila.evaluadas += 1
    if (s.descartada || !EN_EVALUACION.includes(s.etapa)) continue
    if (retrasoDe(s, hoy)) fila.atrasadas += 1
    else fila.alDia += 1
  }

  return [...filas.values()]
    .map((f) => ({ ...f, enCurso: f.alDia + f.atrasadas }))
    .sort((a, b) =>
      a.nombre === SIN_ASIGNAR ? 1 : b.nombre === SIN_ASIGNAR ? -1 : b.enCurso - a.enCurso || a.nombre.localeCompare(b.nombre),
    )
}

export function listaRetrasos(solicitudes, hoy = new Date()) {
  return solicitudes
    .map((s) => ({ solicitud: s, evaluador: evaluadorDe(s), ...retrasoDe(s, hoy) }))
    .filter((r) => r.motivo)
    .sort((a, b) => b.dias - a.dias)
}