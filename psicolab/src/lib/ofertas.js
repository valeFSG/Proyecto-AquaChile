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
// Una fecha con hora llega como la guarda Neon, en UTC y sin zona ('2026-12-11 00:31:00'),
// así que se marca como UTC y el navegador la pasa a la hora de Chile.
export function formatearFecha(fecha) {
  if (!fecha) return '—'
  if (fecha.length > 10) {
    const iso = fecha.replace(' ', 'T')
    const conZona = /(Z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso : `${iso}Z`
    return new Date(conZona).toLocaleDateString('es-CL', FORMATO_FECHA)
  }
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-CL', FORMATO_FECHA)
}

export const ESTADOS_OFERTA = ['Borrador', 'Publicada', 'Cerrada']

export const ESTADO_OFERTA = { Borrador: 'pill-int', Publicada: 'pill-ok', Cerrada: 'pill-no' }

// Botones que corresponden a cada estado, igual que las transiciones que acepta la API.
const ACCIONES_OFERTA = {
  Borrador: [{ estado: 'Publicada', texto: 'Publicar', icono: 'bi-megaphone' }, { estado: 'Cerrada', texto: 'Cerrar', icono: 'bi-x-circle' }],
  Publicada: [{ estado: 'Borrador', texto: 'Despublicar', icono: 'bi-eye-slash' }, { estado: 'Cerrada', texto: 'Cerrar', icono: 'bi-x-circle' }],
  Cerrada: [],
}

export const accionesDeOferta = (estado) => ACCIONES_OFERTA[estado] ?? []

// Convierte el texto de un área (una idea por línea) en el arreglo que guarda la API.
export const lineas = (texto) => texto.split('\n').map((l) => l.trim()).filter(Boolean)