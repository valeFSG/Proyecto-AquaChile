import { pool, bdConfigurada } from './conexion.js'

if (!bdConfigurada()) {
  console.error('Falta DATABASE_URL en api/.env')
  process.exit(1)
}

try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS oferta (
      id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      codigo            TEXT NOT NULL UNIQUE,
      cargo             TEXT NOT NULL,
      familia_cargo     TEXT NOT NULL,
      ubicacion         TEXT NOT NULL,
      modalidad         TEXT NOT NULL CHECK (modalidad IN (
                          'Presencial', 'Híbrida', 'Remota', 'Sistema de turnos')),
      vacantes          INTEGER NOT NULL DEFAULT 1 CHECK (vacantes > 0),
      descripcion       TEXT NOT NULL DEFAULT '',
      requisitos        JSONB NOT NULL DEFAULT '[]',
      funciones         JSONB NOT NULL DEFAULT '[]',
      beneficios        JSONB NOT NULL DEFAULT '[]',
      renta_bruta       INTEGER,
      estado            TEXT NOT NULL DEFAULT 'Borrador' CHECK (estado IN (
                          'Borrador', 'Publicada', 'Cerrada')),
      fecha_publicacion DATE,
      fecha_cierre      DATE,
      creada_por        TEXT NOT NULL,
      creada_el         TIMESTAMP NOT NULL DEFAULT now()
    )`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS postulacion (
      id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      codigo       TEXT NOT NULL UNIQUE,
      oferta_id    TEXT NOT NULL REFERENCES oferta (id),
      nombre       TEXT NOT NULL,
      correo       TEXT NOT NULL,
      telefono     TEXT NOT NULL DEFAULT '',
      nombre_cv    TEXT NOT NULL DEFAULT '',
      carpeta_id   TEXT,
      carpeta_url  TEXT,
      estado       TEXT NOT NULL DEFAULT 'Recibida' CHECK (estado IN (
                     'Recibida', 'En revisión', 'Derivada a evaluación', 'Descartada')),
      solicitud_id TEXT REFERENCES solicitud (id),
      creada_el    TIMESTAMP NOT NULL DEFAULT now(),
      UNIQUE (oferta_id, correo)
    )`)

  // Ofertas de ejemplo, solo si la tabla está vacía. Todos los datos son ficticios.
  const { rows } = await pool.query('SELECT count(*)::int AS total FROM oferta')

  if (rows[0].total === 0) {
    await pool.query(`
      INSERT INTO oferta (codigo, cargo, familia_cargo, ubicacion, modalidad, vacantes,
                          descripcion, requisitos, funciones, beneficios, renta_bruta,
                          estado, fecha_publicacion, fecha_cierre, creada_por) VALUES
      ('AQ-2026-0001', 'Operario de Proceso', 'Operaciones', 'Puerto Montt', 'Sistema de turnos', 4,
       'Participa en la línea de proceso cumpliendo los estándares de calidad e inocuidad.',
       '["Enseñanza media completa","Disponibilidad para turnos rotativos","Deseable experiencia en planta de proceso"]',
       '["Operar la línea según el estándar","Registrar los controles del turno","Mantener el orden y la limpieza del puesto"]',
       '["Casino y transporte acercamiento","Seguro complementario de salud","Bono de producción"]',
       680000, 'Publicada', '2026-12-01', '2026-12-28', 'Camila Rojas'),

      ('AQ-2026-0002', 'Analista de Compras', 'Administración', 'Puerto Varas', 'Híbrida', 1,
       'Gestiona el abastecimiento de insumos críticos y la relación con proveedores.',
       '["Título técnico o profesional del área","Dos años de experiencia en compras","Excel intermedio"]',
       '["Cotizar y comparar proveedores","Emitir y hacer seguimiento a órdenes de compra","Mantener actualizado el maestro de proveedores"]',
       '["Dos días de teletrabajo","Seguro complementario","Capacitación continua"]',
       1150000, 'Publicada', '2026-12-03', '2026-12-30', 'Camila Rojas'),

      ('AQ-2026-0003', 'Supervisor Eléctrico', 'Mantención', 'Calbuco', 'Presencial', 1,
       'Lidera al equipo de mantención eléctrica de planta y asegura la continuidad operacional.',
       '["Ingeniería en ejecución eléctrica o afín","Experiencia liderando equipos","Conocimiento de normativa SEC"]',
       '["Planificar la mantención preventiva","Supervisar al equipo de turno","Reportar indicadores de disponibilidad"]',
       '["Movilización","Seguro complementario","Bono de cumplimiento"]',
       1600000, 'Publicada', '2026-11-28', '2026-12-22', 'Diego Fuentes'),

      ('AQ-2026-0004', 'Ejecutivo Comercial', 'Comercial', 'Puerto Montt', 'Remota', 2,
       'Desarrolla la cartera de clientes nacionales y da seguimiento a los despachos.',
       '["Título profesional del área comercial","Inglés intermedio","Disponibilidad para viajar"]',
       '["Prospectar nuevos clientes","Negociar condiciones comerciales","Coordinar con logística los despachos"]',
       '["Trabajo remoto","Comisiones por cumplimiento","Seguro complementario"]',
       NULL, 'Publicada', '2026-12-05', '2027-01-09', 'Camila Rojas'),

      ('AQ-2026-0005', 'Jefe de Turno Planta', 'Operaciones', 'Quellón', 'Sistema de turnos', 1,
       'Conduce el turno de planta asegurando el cumplimiento del programa de producción.',
       '["Ingeniería en alimentos o afín","Tres años en planta de proceso","Disponibilidad para turnos"]',
       '["Dirigir al personal del turno","Controlar el programa de producción","Velar por la seguridad del equipo"]',
       '["Alojamiento y alimentación","Seguro complementario","Bono de turno"]',
       1800000, 'Borrador', NULL, NULL, 'Diego Fuentes')`)

    console.log('Tablas de ofertas creadas con 5 ofertas de ejemplo.')
  } else {
    console.log('Tablas de ofertas creadas. Ya había ofertas, no se insertaron ejemplos.')
  }
} catch (error) {
  console.error('No se pudo migrar:', error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}