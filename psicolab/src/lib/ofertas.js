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

const FORMATO_FECHA = { day: 'numeric', month: 'short', year: 'numeric' }

// Una fecha sola ('AAAA-MM-DD') se arma en hora local para no correr un día.
// Una fecha con hora (la de la postulación) ya viene en UTC y se convierte directo.
export function formatearFecha(fecha) {
  if (!fecha) return '—'
  if (fecha.includes('T')) return new Date(fecha).toLocaleDateString('es-CL', FORMATO_FECHA)
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-CL', FORMATO_FECHA)
}