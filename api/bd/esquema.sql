-- Esquema de la base de datos del sistema psicolaboral.
-- Todos los datos de ejemplo son ficticios.

DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS postulacion;
DROP TABLE IF EXISTS oferta;
DROP TABLE IF EXISTS evaluacion;
DROP TABLE IF EXISTS solicitud;
DROP TABLE IF EXISTS candidato;

-- Usuarios del sistema. La contraseña se guarda solo como hash bcrypt.
CREATE TABLE usuario (
  id         SERIAL PRIMARY KEY,
  correo     TEXT NOT NULL UNIQUE,
  nombre     TEXT NOT NULL,
  rol        TEXT NOT NULL CHECK (rol IN (
               'Analista de Reclutamiento', 'Profesional Evaluador', 'Jefatura')),
  clave_hash TEXT NOT NULL
);

CREATE TABLE candidato (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  nombre           TEXT NOT NULL,
  correo           TEXT NOT NULL UNIQUE,
  telefono         TEXT NOT NULL DEFAULT '',
  tipo             TEXT NOT NULL CHECK (tipo IN ('Externo', 'Interno')),
  area_actual      TEXT,
  cargo_actual     TEXT,
  antiguedad_anios INTEGER CHECK (antiguedad_anios >= 0)
);

CREATE TABLE solicitud (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  candidato_id    TEXT NOT NULL REFERENCES candidato (id),
  cargo           TEXT NOT NULL,
  familia_cargo   TEXT NOT NULL,
  analista        TEXT NOT NULL,
  nombre_cv       TEXT NOT NULL DEFAULT '',
  etapa           TEXT NOT NULL DEFAULT 'Evaluación recibida' CHECK (etapa IN (
                    'Evaluación recibida', 'Entrevista agendada', 'Entrevista realizada',
                    'Informe enviado', 'Entrevista con jefe de área', 'Contratación')),
  descartada      BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_solicitud DATE NOT NULL DEFAULT CURRENT_DATE,
  carpeta_id      TEXT,
  carpeta_url     TEXT,
  fecha_entrevista TIMESTAMP,
  entrevistador    TEXT,
  evento_id        TEXT,
  evento_url       TEXT,
  meet_url         TEXT,
  informe_url      TEXT
);

CREATE TABLE evaluacion (
  id            SERIAL PRIMARY KEY,
  solicitud_id  TEXT NOT NULL UNIQUE REFERENCES solicitud (id) ON DELETE CASCADE,
  fecha         DATE,
  categoria     TEXT CHECK (categoria IN (
                  'Recomendado', 'Recomendado con observaciones', 'No recomendado')),
  observaciones TEXT NOT NULL DEFAULT '',
  competencias  JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(competencias) = 'array')
);

INSERT INTO usuario (correo, nombre, rol, clave_hash) VALUES
  ('analista@aquachile.demo', 'Camila Rojas', 'Analista de Reclutamiento',
   '$2b$10$VaoxuGLr.O3/4tMgX9oOa.TJV/JhF8IxfKPonMaZSo3jv4aDhpLPi'),
  ('evaluador@aquachile.demo', 'Paula Herrera', 'Profesional Evaluador',
   '$2b$10$WnPDMLomxavbpTu1vN137uGeEgf2zTDXWk.FIj3Th0Z3oho35OzJe'),
  ('jefatura@aquachile.demo', 'Andrés Muñoz', 'Jefatura',
   '$2b$10$85zVxDA2ttoaKIlHDelvAe5fk/BdybgLT6e.VxVDqo2UPm60odHLW'),
  ('evaluadora2@aquachile.demo', 'Daniela Fuentes', 'Profesional Evaluador',
   '$2b$10$WnPDMLomxavbpTu1vN137uGeEgf2zTDXWk.FIj3Th0Z3oho35OzJe'),
  ('evaluador3@aquachile.demo', 'Rodrigo Valdés', 'Profesional Evaluador',
   '$2b$10$WnPDMLomxavbpTu1vN137uGeEgf2zTDXWk.FIj3Th0Z3oho35OzJe');

INSERT INTO candidato (id, nombre, correo, telefono, tipo, area_actual, cargo_actual, antiguedad_anios) VALUES
  ('c1', 'María Fernanda Soto', 'maria.soto@correo.cl', '+56 9 8412 7730', 'Externo', NULL, NULL, NULL),
  ('c2', 'Juan Pablo Márquez', 'jp.marquez@correo.cl', '+56 9 7765 2214', 'Interno', 'Bodega', 'Auxiliar de Bodega', 4),
  ('c3', 'Ignacia Vera Muñoz', 'ignacia.vera@correo.cl', '+56 9 6238 9015', 'Externo', NULL, NULL, NULL),
  ('c4', 'Rodrigo Pinto Lagos', 'r.pinto@correo.cl', '+56 9 5590 4471', 'Interno', 'Planta 2', 'Operario de Proceso', 6);

INSERT INTO solicitud (id, candidato_id, cargo, familia_cargo, analista, nombre_cv, etapa, fecha_solicitud) VALUES
  ('1', 'c1', 'Jefe de Turno Planta', 'Operaciones', 'Camila Rojas', 'cv-maria-soto.pdf', 'Evaluación recibida', '2026-09-01'),
  ('2', 'c2', 'Analista de Compras', 'Administración', 'Camila Rojas', 'cv-jp-marquez.pdf', 'Entrevista realizada', '2026-08-28'),
  ('3', 'c3', 'Supervisor Eléctrico', 'Mantención', 'Diego Fuentes', 'cv-ignacia-vera.pdf', 'Informe enviado', '2026-08-25'),
  ('4', 'c4', 'Supervisor de Línea', 'Operaciones', 'Diego Fuentes', 'cv-rodrigo-pinto.pdf', 'Entrevista agendada', '2026-09-10');

INSERT INTO evaluacion (solicitud_id, fecha, categoria, observaciones) VALUES
  ('3', '2026-09-03', 'Recomendado', 'Buen manejo técnico y disposición al trabajo en equipo.');

CREATE TABLE oferta (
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
);

-- Una persona postula una sola vez a cada oferta, pero puede postular a varias.
CREATE TABLE postulacion (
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
);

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
   1800000, 'Borrador', NULL, NULL, 'Diego Fuentes');