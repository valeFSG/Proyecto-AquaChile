import { pool } from './conexion.js'

// Prefijo del código legible de cada tabla. Es una constante del módulo:
// el nombre de la tabla nunca viene de la petición, así que interpolarlo
// en el SQL no abre una inyección.
const PREFIJOS = { oferta: 'AQ', postulacion: 'PA' }

// Campos que el analista puede editar. Lo que no esté acá se ignora,
// aunque venga en el cuerpo de la petición.
const EDITABLES = [
  'cargo', 'familia_cargo', 'ubicacion', 'modalidad', 'vacantes',
  'descripcion', 'requisitos', 'funciones', 'beneficios', 'renta_bruta',
  'fecha_cierre',
]

const aCamel = (texto) => texto.replace(/_(\w)/g, (_, letra) => letra.toUpperCase())

function aOferta(fila) {
  return {
    id: fila.id,
    codigo: fila.codigo,
    cargo: fila.cargo,
    familiaCargo: fila.familia_cargo,
    ubicacion: fila.ubicacion,
    modalidad: fila.modalidad,
    vacantes: fila.vacantes,
    descripcion: fila.descripcion,
    requisitos: fila.requisitos ?? [],
    funciones: fila.funciones ?? [],
    beneficios: fila.beneficios ?? [],
    rentaBruta: fila.renta_bruta,
    estado: fila.estado,
    fechaPublicacion: fila.fecha_publicacion,
    fechaCierre: fila.fecha_cierre,
    creadaPor: fila.creada_por,
  }
}

function aPostulacion(fila) {
  const postulacion = {
    id: fila.id,
    codigo: fila.codigo,
    ofertaId: fila.oferta_id,
    nombre: fila.nombre,
    correo: fila.correo,
    telefono: fila.telefono,
    nombreCv: fila.nombre_cv,
    estado: fila.estado,
    creadaEl: fila.creada_el,
  }
  if (fila.carpeta_id) {
    postulacion.carpetaId = fila.carpeta_id
    postulacion.carpetaUrl = fila.carpeta_url
  }
  if (fila.solicitud_id) postulacion.solicitudId = fila.solicitud_id
  if (fila.cargo) postulacion.cargo = fila.cargo
  return postulacion
}

// Correlativo legible por año: AQ-2026-0001, PA-2026-0001.
async function siguienteCodigo(tabla) {
  const prefijo = PREFIJOS[tabla]
  if (!prefijo) throw new Error(`Tabla sin prefijo: ${tabla}`)

  const anio = new Date().getFullYear()
  const { rows } = await pool.query(
    `SELECT codigo FROM ${tabla} WHERE codigo LIKE $1 ORDER BY codigo DESC LIMIT 1`,
    [`${prefijo}-${anio}-%`],
  )

  const ultimo = rows[0] ? Number(rows[0].codigo.slice(-4)) : 0
  return `${prefijo}-${anio}-${String(ultimo + 1).padStart(4, '0')}`
}

export async function listarOfertas(estado) {
  const { rows } = await pool.query(
    `SELECT * FROM oferta
      WHERE ($1::text IS NULL OR estado = $1)
      ORDER BY creada_el DESC`,
    [estado ?? null],
  )
  return rows.map(aOferta)
}

// Solo las publicadas, con búsqueda y filtros opcionales.
export async function listarOfertasPublicas(filtros = {}) {
  const { rows } = await pool.query(
    `SELECT * FROM oferta
      WHERE estado = 'Publicada'
        AND ($1::text IS NULL OR cargo ILIKE '%' || $1 || '%'
                              OR descripcion ILIKE '%' || $1 || '%')
        AND ($2::text IS NULL OR familia_cargo = $2)
        AND ($3::text IS NULL OR ubicacion = $3)
        AND ($4::text IS NULL OR modalidad = $4)
      ORDER BY fecha_publicacion DESC`,
    [filtros.q || null, filtros.familia || null,
      filtros.ubicacion || null, filtros.modalidad || null],
  )
  return rows.map(aOferta)
}

export async function obtenerOferta(id) {
  const { rows } = await pool.query('SELECT * FROM oferta WHERE id = $1', [id])
  return rows[0] ? aOferta(rows[0]) : null
}

export async function obtenerOfertaPublica(id) {
  const { rows } = await pool.query(
    "SELECT * FROM oferta WHERE id = $1 AND estado = 'Publicada'", [id],
  )
  return rows[0] ? aOferta(rows[0]) : null
}

export async function crearOferta(datos) {
  const { rows } = await pool.query(
    `INSERT INTO oferta (codigo, cargo, familia_cargo, ubicacion, modalidad, vacantes,
                         descripcion, requisitos, funciones, beneficios, renta_bruta,
                         fecha_cierre, creada_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *`,
    [await siguienteCodigo('oferta'), datos.cargo, datos.familiaCargo, datos.ubicacion,
      datos.modalidad, datos.vacantes ?? 1, datos.descripcion ?? '',
      JSON.stringify(datos.requisitos ?? []), JSON.stringify(datos.funciones ?? []),
      JSON.stringify(datos.beneficios ?? []), datos.rentaBruta ?? null,
      datos.fechaCierre ?? null, datos.creadaPor],
  )
  return aOferta(rows[0])
}

// Arma el UPDATE solo con los campos que llegaron y están permitidos.
export async function actualizarOferta(id, datos) {
  const columnas = []
  const valores = [id]

  for (const columna of EDITABLES) {
    const campo = aCamel(columna)
    if (datos[campo] === undefined) continue

    const valor = Array.isArray(datos[campo]) ? JSON.stringify(datos[campo]) : datos[campo]
    valores.push(valor)
    columnas.push(`${columna} = $${valores.length}`)
  }

  if (columnas.length === 0) return obtenerOferta(id)

  const { rows } = await pool.query(
    `UPDATE oferta SET ${columnas.join(', ')} WHERE id = $1 RETURNING *`, valores,
  )
  return rows[0] ? aOferta(rows[0]) : null
}

// Al publicar se deja la fecha; al volver a borrador se borra.
export async function cambiarEstadoOferta(id, estado) {
  const { rows } = await pool.query(
    `UPDATE oferta
        SET estado = $2,
            fecha_publicacion = CASE
              WHEN $2 = 'Publicada' THEN COALESCE(fecha_publicacion, CURRENT_DATE)
              WHEN $2 = 'Borrador'  THEN NULL
              ELSE fecha_publicacion END
      WHERE id = $1
      RETURNING *`,
    [id, estado],
  )
  return rows[0] ? aOferta(rows[0]) : null
}

export async function eliminarOferta(id) {
  const { rowCount } = await pool.query('DELETE FROM oferta WHERE id = $1', [id])
  return rowCount > 0
}

export async function crearPostulacion(datos) {
  const { rows } = await pool.query(
    `INSERT INTO postulacion (codigo, oferta_id, nombre, correo, telefono, nombre_cv)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [await siguienteCodigo('postulacion'), datos.ofertaId, datos.nombre,
      datos.correo, datos.telefono ?? '', datos.nombreCv ?? ''],
  )
  return aPostulacion(rows[0])
}

export async function guardarCarpetaPostulacion(id, carpetaId, carpetaUrl) {
  const { rows } = await pool.query(
    `UPDATE postulacion SET carpeta_id = $2, carpeta_url = $3
      WHERE id = $1 RETURNING *`,
    [id, carpetaId, carpetaUrl],
  )
  return rows[0] ? aPostulacion(rows[0]) : null
}

// Consulta pública: devuelve el estado, nunca el CV ni la carpeta.
export async function postulacionPorCodigo(codigo) {
  const { rows } = await pool.query(
    `SELECT p.codigo, p.estado, p.creada_el, o.cargo
       FROM postulacion p
       JOIN oferta o ON o.id = p.oferta_id
      WHERE p.codigo = $1`,
    [codigo],
  )
  if (!rows[0]) return null

  return {
    codigo: rows[0].codigo,
    cargo: rows[0].cargo,
    estado: rows[0].estado,
    fecha: rows[0].creada_el,
  }
}

export async function listarPostulaciones(ofertaId) {
  const { rows } = await pool.query(
    `SELECT p.*, o.cargo FROM postulacion p
       JOIN oferta o ON o.id = p.oferta_id
      WHERE p.oferta_id = $1
      ORDER BY p.creada_el DESC`,
    [ofertaId],
  )
  return rows.map(aPostulacion)
}

export async function actualizarPostulacion(id, datos) {
  const { rows } = await pool.query(
    `UPDATE postulacion
        SET estado       = COALESCE($2, estado),
            solicitud_id = COALESCE($3, solicitud_id)
      WHERE id = $1
      RETURNING *`,
    [id, datos.estado ?? null, datos.solicitudId ?? null],
  )
  return rows[0] ? aPostulacion(rows[0]) : null
}