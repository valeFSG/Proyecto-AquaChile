import { pool, bdConfigurada } from './conexion.js'

if (!bdConfigurada()) {
  console.error('Falta DATABASE_URL en api/.env')
  process.exit(1)
}

// Dos evaluadores ficticios más, para que el entrevistador se elija de una lista.
try {
  await pool.query(`
    INSERT INTO usuario (correo, nombre, rol, clave_hash) VALUES
      ('evaluadora2@aquachile.demo', 'Daniela Fuentes', 'Profesional Evaluador',
       '$2b$10$WnPDMLomxavbpTu1vN137uGeEgf2zTDXWk.FIj3Th0Z3oho35OzJe'),
      ('evaluador3@aquachile.demo', 'Rodrigo Valdés', 'Profesional Evaluador',
       '$2b$10$WnPDMLomxavbpTu1vN137uGeEgf2zTDXWk.FIj3Th0Z3oho35OzJe')
    ON CONFLICT (correo) DO NOTHING`)

  console.log('Evaluadores listos.')
} catch (error) {
  console.error('No se pudo migrar:', error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}