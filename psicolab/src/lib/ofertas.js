export const MODALIDADES = ['Presencial', 'Híbrida', 'Remota', 'Sistema de turnos']

export const ICONO_MODALIDAD = {
  Presencial: 'bi-building',
  Híbrida: 'bi-arrow-left-right',
  Remota: 'bi-house',
  'Sistema de turnos': 'bi-clock-history',
}

export const ESTADO_POSTULACION = {
  Recibida: 'pill-ext',
  'En revisión': 'pill-obs',
  'Derivada a evaluación': 'pill-ok',
  Descartada: 'pill-no',
}

export function formatearRenta(renta) {
  return renta == null ? 'A convenir' : `$${renta.toLocaleString('es-CL')} bruto`
}

// Las fechas llegan como 'AAAA-MM-DD'; se leen como fecha local para no correr un día.
export function formatearFecha(fecha) {
  if (!fecha) return '—'
  const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
}