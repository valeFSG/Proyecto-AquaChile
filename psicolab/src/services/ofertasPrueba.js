// Datos ficticios con la misma forma que el contrato de la API de ofertas.
// Sirven para construir el portal mientras la API no está en main.
const OFERTAS = [
  {
    id: 'of-01', codigo: 'AQ-2026-0007', cargo: 'Operario de Proceso', familiaCargo: 'Operaciones',
    ubicacion: 'Puerto Montt', modalidad: 'Sistema de turnos', vacantes: 3, rentaBruta: 850000,
    estado: 'Publicada', fechaPublicacion: '2026-12-01', fechaCierre: '2026-12-28',
    descripcion: 'Buscamos personas para integrarse a la línea de proceso primario de nuestra planta, apoyando el faenado y empaque de salmón con altos estándares de calidad e inocuidad.',
    requisitos: ['Enseñanza media completa', 'Disponibilidad para turnos rotativos 4x4', 'Deseable experiencia en plantas de proceso'],
    funciones: ['Operar equipos de la línea de proceso', 'Controlar el peso y la calidad del producto', 'Mantener el orden y la limpieza del puesto de trabajo'],
    beneficios: ['Bus de acercamiento', 'Casino en planta', 'Bono de producción mensual'],
  },
  {
    id: 'of-02', codigo: 'AQ-2026-0008', cargo: 'Eléctrico Industrial', familiaCargo: 'Mantención',
    ubicacion: 'Calbuco', modalidad: 'Sistema de turnos', vacantes: 1, rentaBruta: 1250000,
    estado: 'Publicada', fechaPublicacion: '2026-12-03', fechaCierre: '2026-12-31',
    descripcion: 'Responsable de la mantención eléctrica preventiva y correctiva de los equipos de planta y de las salas de máquinas.',
    requisitos: ['Título técnico en electricidad', 'Licencia SEC clase D o superior', '2 años de experiencia en industria'],
    funciones: ['Ejecutar el plan de mantención preventiva', 'Diagnosticar y reparar fallas eléctricas', 'Registrar las intervenciones en el sistema de mantención'],
    beneficios: ['Seguro complementario de salud', 'Capacitación técnica anual', 'Bono por turno de noche'],
  },
  {
    id: 'of-03', codigo: 'AQ-2026-0009', cargo: 'Encargado de Adquisiciones', familiaCargo: 'Administración',
    ubicacion: 'Puerto Montt', modalidad: 'Híbrida', vacantes: 1, rentaBruta: null,
    estado: 'Publicada', fechaPublicacion: '2026-12-05', fechaCierre: '2027-01-10',
    descripcion: 'Gestionará las compras de insumos y servicios de la zona sur, coordinando con proveedores y con las áreas de operación.',
    requisitos: ['Título profesional en Administración o Ingeniería Comercial', 'Manejo de ERP y Excel intermedio', '3 años de experiencia en compras'],
    funciones: ['Cotizar y emitir órdenes de compra', 'Evaluar el desempeño de proveedores', 'Controlar el presupuesto de adquisiciones'],
    beneficios: ['Dos días de teletrabajo a la semana', 'Seguro complementario de salud', 'Aguinaldo de fiestas patrias y Navidad'],
  },
  {
    id: 'of-04', codigo: 'AQ-2026-0010', cargo: 'Ejecutivo Comercial', familiaCargo: 'Comercial',
    ubicacion: 'Santiago', modalidad: 'Híbrida', vacantes: 2, rentaBruta: 1100000,
    estado: 'Publicada', fechaPublicacion: '2026-12-02', fechaCierre: '2026-12-30',
    descripcion: 'Atenderá la cartera de clientes nacionales del canal retail, impulsando la venta de productos con valor agregado.',
    requisitos: ['Título profesional o técnico en áreas comerciales', 'Experiencia en ventas B2B', 'Licencia de conducir clase B'],
    funciones: ['Visitar y fidelizar clientes', 'Preparar propuestas comerciales', 'Hacer seguimiento a las metas de venta'],
    beneficios: ['Comisiones por cumplimiento de metas', 'Asignación de movilización', 'Teléfono corporativo'],
  },
  {
    id: 'of-05', codigo: 'AQ-2026-0011', cargo: 'Encargado de Calidad', familiaCargo: 'Operaciones',
    ubicacion: 'Quellón', modalidad: 'Presencial', vacantes: 1, rentaBruta: 1400000,
    estado: 'Publicada', fechaPublicacion: '2026-12-06', fechaCierre: '2027-01-05',
    descripcion: 'Liderará el aseguramiento de calidad en el centro de proceso, velando por el cumplimiento de las normas de inocuidad.',
    requisitos: ['Título en Ingeniería en Alimentos o afín', 'Conocimiento de HACCP y BRC', 'Experiencia liderando equipos'],
    funciones: ['Supervisar los controles de calidad en línea', 'Coordinar auditorías internas y externas', 'Capacitar al personal en buenas prácticas'],
    beneficios: ['Bono de zona', 'Alojamiento los primeros tres meses', 'Seguro complementario de salud'],
  },
  {
    id: 'of-06', codigo: 'AQ-2026-0012', cargo: 'Analista de Ventas', familiaCargo: 'Comercial',
    ubicacion: 'Puerto Montt', modalidad: 'Remota', vacantes: 1, rentaBruta: 1300000,
    estado: 'Publicada', fechaPublicacion: '2026-12-08', fechaCierre: '2027-01-15',
    descripcion: 'Analizará la información comercial para apoyar las decisiones de precios y de planificación de ventas.',
    requisitos: ['Título en Ingeniería Comercial o Industrial', 'Excel avanzado y deseable Power BI', '1 año de experiencia en análisis'],
    funciones: ['Construir reportes de ventas semanales', 'Proyectar la demanda por mercado', 'Apoyar la preparación del presupuesto comercial'],
    beneficios: ['Trabajo 100% remoto', 'Horario flexible', 'Bono anual por desempeño'],
  },
  {
    id: 'of-07', codigo: 'AQ-2026-0013', cargo: 'Jefe de Planta', familiaCargo: 'Operaciones',
    ubicacion: 'Puerto Montt', modalidad: 'Presencial', vacantes: 1, rentaBruta: null,
    estado: 'Borrador', fechaPublicacion: null, fechaCierre: null,
    descripcion: 'Oferta en preparación.', requisitos: [], funciones: [], beneficios: [],
  },
  {
    id: 'of-08', codigo: 'AQ-2026-0004', cargo: 'Supervisor de Línea', familiaCargo: 'Operaciones',
    ubicacion: 'Calbuco', modalidad: 'Sistema de turnos', vacantes: 1, rentaBruta: 1000000,
    estado: 'Cerrada', fechaPublicacion: '2026-10-01', fechaCierre: '2026-10-31',
    descripcion: 'Proceso cerrado.', requisitos: [], funciones: [], beneficios: [],
  },
]

const postulaciones = new Map([
  ['PA-2026-0001', { codigo: 'PA-2026-0001', ofertaId: 'of-01', correo: 'postulante.demo@correo.cl', estado: 'En revisión', fecha: '2026-12-05' }],
])

const esperar = () => new Promise((listo) => setTimeout(listo, 250))
const normalizar = (texto = '') => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const CAMPOS_RESUMEN = ['id', 'codigo', 'cargo', 'familiaCargo', 'ubicacion', 'modalidad', 'vacantes', 'rentaBruta', 'fechaPublicacion', 'fechaCierre']
const elegir = (objeto, campos) => Object.fromEntries(campos.map((campo) => [campo, objeto[campo]]))
const resumen = (oferta) => elegir(oferta, CAMPOS_RESUMEN)
const publicada = (id) => OFERTAS.find((o) => o.id === id && o.estado === 'Publicada')

export async function obtenerOfertas({ q = '', familia = '', ubicacion = '', modalidad = '' } = {}) {
  await esperar()
  const buscado = normalizar(q.trim())
  return OFERTAS.filter(
    (o) =>
      o.estado === 'Publicada' &&
      (!buscado || normalizar(`${o.cargo} ${o.descripcion}`).includes(buscado)) &&
      (!familia || o.familiaCargo === familia) &&
      (!ubicacion || o.ubicacion === ubicacion) &&
      (!modalidad || o.modalidad === modalidad),
  ).map(resumen)
}

export async function obtenerOferta(id) {
  await esperar()
  const oferta = publicada(id)
  if (!oferta) throw new Error('Esta oferta no existe o ya no está publicada.')
  return elegir(oferta, [...CAMPOS_RESUMEN, 'descripcion', 'requisitos', 'funciones', 'beneficios'])
}

export async function postular(id, { nombre, correo, telefono, cv }) {
  await esperar()
  const oferta = publicada(id)
  if (!oferta) throw new Error('Esta oferta no existe o ya no está publicada.')
  if (!nombre || !correo || !telefono || !cv) throw new Error('Faltan datos de la postulación.')
  if (!cv.name.toLowerCase().endsWith('.pdf')) throw new Error('El CV debe ser un archivo PDF.')
  const repetida = [...postulaciones.values()].some(
    (p) => p.ofertaId === id && p.correo.toLowerCase() === correo.toLowerCase(),
  )
  if (repetida) throw new Error('Ya postulaste a esta oferta con ese correo.')

  const codigo = `PA-2026-${String(postulaciones.size + 1).padStart(4, '0')}`
  postulaciones.set(codigo, { codigo, ofertaId: id, correo, estado: 'Recibida', fecha: new Date().toISOString().slice(0, 10) })
  return { codigo, oferta: oferta.cargo, mensaje: 'Recibimos tu postulación. Guarda este código para consultar su estado.' }
}

export async function consultarPostulacion(codigo) {
  await esperar()
  const postulacion = postulaciones.get(codigo.trim().toUpperCase())
  if (!postulacion) throw new Error('No encontramos una postulación con ese código.')
  // Igual que la API: no devuelve el correo, el CV ni la carpeta.
  return { ...elegir(postulacion, ['codigo', 'estado', 'fecha']), cargo: OFERTAS.find((o) => o.id === postulacion.ofertaId).cargo }
}