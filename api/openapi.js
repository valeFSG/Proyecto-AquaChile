// Contrato de la API en formato OpenAPI 3.1. Vive aparte de index.js para no
// mezclar la documentación con la implementación; se sirve en /api/docs.

const error = (descripcion) => ({
  description: descripcion,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
    },
  },
})

const json = (descripcion, schema) => ({
  description: descripcion,
  content: { 'application/json': { schema } },
})

const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` })

const idEnRuta = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'string' },
}

export const openapi = {
  openapi: '3.1.0',

  info: {
    title: 'API del sistema de evaluación psicolaboral · AquaChile',
    version: '2.0.0',
    description:
      'API REST del MVP académico de evaluación psicolaboral. Backend monolítico '
      + 'en Node y Express sobre PostgreSQL, con autenticación JWT y permisos por rol.\n\n'
      + 'Las rutas bajo `/api/publico` son el portal de ofertas y no requieren sesión. '
      + 'Todas las demás exigen un token Bearer obtenido en `/api/login`.\n\n'
      + 'Todos los datos del sistema son ficticios. Es un prototipo académico, '
      + 'no un sistema productivo de AquaChile.',
  },

  servers: [
    { url: 'https://aquachile-api-h7ar.onrender.com', description: 'Servicio publicado en Render' },
    { url: 'http://localhost:3000', description: 'Entorno local de desarrollo' },
  ],

  tags: [
    { name: 'Autenticación', description: 'Inicio de sesión y emisión del token' },
    { name: 'Portal público', description: 'Ofertas y postulaciones sin iniciar sesión' },
    { name: 'Ofertas', description: 'Gestión interna de ofertas y postulaciones' },
    { name: 'Candidatos', description: 'Fichas de las personas evaluadas' },
    { name: 'Solicitudes', description: 'Proceso de evaluación psicolaboral' },
  ],

  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },

    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string' } },
        example: { error: 'Tu rol no tiene permiso para esta acción.' },
      },

      Credenciales: {
        type: 'object',
        required: ['correo', 'clave'],
        properties: {
          correo: { type: 'string', format: 'email', example: 'analista@aquachile.demo' },
          clave: { type: 'string', format: 'password' },
        },
      },

      Sesion: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'JWT válido por 8 horas' },
          usuario: {
            type: 'object',
            properties: {
              correo: { type: 'string' },
              nombre: { type: 'string' },
              rol: {
                type: 'string',
                enum: ['Analista de Reclutamiento', 'Profesional Evaluador', 'Jefatura'],
              },
            },
          },
        },
      },

      Oferta: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          codigo: { type: 'string', example: 'AQ-2026-0001' },
          cargo: { type: 'string', example: 'Operario de Proceso' },
          familiaCargo: {
            type: 'string',
            enum: ['Operaciones', 'Administración', 'Mantención', 'Comercial'],
          },
          ubicacion: { type: 'string', example: 'Puerto Montt' },
          modalidad: {
            type: 'string',
            enum: ['Presencial', 'Híbrida', 'Remota', 'Sistema de turnos'],
          },
          vacantes: { type: 'integer', minimum: 1, example: 4 },
          descripcion: { type: 'string' },
          requisitos: { type: 'array', items: { type: 'string' } },
          funciones: { type: 'array', items: { type: 'string' } },
          beneficios: { type: 'array', items: { type: 'string' } },
          rentaBruta: {
            type: ['integer', 'null'],
            description: 'Nulo cuando la renta es a convenir',
            example: 680000,
          },
          estado: { type: 'string', enum: ['Borrador', 'Publicada', 'Cerrada'] },
          fechaPublicacion: { type: ['string', 'null'], format: 'date' },
          fechaCierre: { type: ['string', 'null'], format: 'date' },
          creadaPor: { type: 'string' },
        },
      },

      OfertaNueva: {
        type: 'object',
        required: ['cargo', 'familiaCargo', 'ubicacion', 'modalidad'],
        properties: {
          cargo: { type: 'string' },
          familiaCargo: {
            type: 'string',
            enum: ['Operaciones', 'Administración', 'Mantención', 'Comercial'],
          },
          ubicacion: { type: 'string' },
          modalidad: {
            type: 'string',
            enum: ['Presencial', 'Híbrida', 'Remota', 'Sistema de turnos'],
          },
          vacantes: { type: 'integer', minimum: 1, default: 1 },
          descripcion: { type: 'string' },
          requisitos: { type: 'array', items: { type: 'string' } },
          funciones: { type: 'array', items: { type: 'string' } },
          beneficios: { type: 'array', items: { type: 'string' } },
          rentaBruta: { type: ['integer', 'null'] },
          fechaCierre: { type: ['string', 'null'], format: 'date' },
        },
      },

      Postulacion: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          codigo: { type: 'string', example: 'PA-2026-0001' },
          ofertaId: { type: 'string' },
          nombre: { type: 'string' },
          correo: { type: 'string', format: 'email' },
          telefono: { type: 'string' },
          nombreCv: { type: 'string' },
          carpetaUrl: {
            type: 'string',
            description: 'Carpeta privada en Drive. Solo para usuarios autorizados.',
          },
          estado: {
            type: 'string',
            enum: ['Recibida', 'En revisión', 'Derivada a evaluación', 'Descartada'],
          },
          solicitudId: {
            type: 'string',
            description: 'Se llena cuando el analista deriva la postulación a evaluación',
          },
        },
      },

      EstadoPostulacion: {
        type: 'object',
        description: 'Respuesta pública: nunca incluye el CV ni el enlace de la carpeta.',
        properties: {
          codigo: { type: 'string', example: 'PA-2026-0001' },
          cargo: { type: 'string' },
          estado: { type: 'string' },
          fecha: { type: 'string', format: 'date-time' },
        },
      },

      Candidato: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          nombre: { type: 'string' },
          correo: { type: 'string', format: 'email' },
          telefono: { type: 'string' },
          tipo: { type: 'string', enum: ['Externo', 'Interno'] },
          areaActual: { type: 'string', description: 'Solo para candidatos internos' },
          cargoActual: { type: 'string', description: 'Solo para candidatos internos' },
          antiguedadAnios: { type: 'integer', minimum: 0 },
        },
      },

      Competencia: {
        type: 'object',
        required: ['nombre', 'nivel'],
        properties: {
          nombre: { type: 'string', example: 'Trabajo en equipo' },
          nivel: {
            type: 'string',
            enum: ['Destacado', 'Satisfactorio', 'En desarrollo', 'Por debajo de lo esperado'],
          },
          justificacion: {
            type: 'string',
            description: 'Obligatoria cuando el nivel está por debajo de lo esperado',
          },
        },
      },

      Solicitud: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          cargo: { type: 'string' },
          familiaCargo: { type: 'string' },
          analista: { type: 'string' },
          nombreCv: { type: 'string' },
          etapa: {
            type: 'string',
            enum: [
              'Evaluación recibida', 'Entrevista agendada', 'Entrevista realizada',
              'Informe enviado', 'Entrevista con jefe de área', 'Contratación',
            ],
          },
          descartada: { type: 'boolean' },
          fechaSolicitud: { type: 'string', format: 'date' },
          carpetaUrl: { type: 'string' },
          fechaEntrevista: { type: 'string', format: 'date-time' },
          entrevistador: { type: 'string' },
          eventoUrl: { type: 'string', description: 'Evento en Google Calendar' },
          meetUrl: { type: 'string', description: 'Sala de Google Meet de la entrevista' },
          informeUrl: { type: 'string', description: 'Informe en Google Drive' },
          categoria: {
            type: 'string',
            enum: ['Recomendado', 'Recomendado con observaciones', 'No recomendado'],
          },
          observaciones: { type: 'string' },
          competencias: { type: 'array', items: ref('Competencia') },
          candidato: ref('Candidato'),
        },
      },

      SolicitudNueva: {
        type: 'object',
        required: ['nombre', 'correo', 'familiaCargo', 'cargo', 'analista'],
        properties: {
          tipo: { type: 'string', enum: ['Externo', 'Interno'], default: 'Externo' },
          nombre: { type: 'string' },
          correo: { type: 'string', format: 'email' },
          telefono: { type: 'string' },
          familiaCargo: { type: 'string' },
          cargo: { type: 'string' },
          analista: { type: 'string' },
          nombreCv: { type: 'string' },
          areaActual: { type: 'string', description: 'Obligatorio si el tipo es Interno' },
          cargoActual: { type: 'string', description: 'Obligatorio si el tipo es Interno' },
        },
      },

      Evaluador: {
        type: 'object',
        properties: { id: { type: 'integer' }, nombre: { type: 'string' } },
      },
    },
  },

  // Por defecto todo exige token. Las rutas públicas lo anulan con security: [].
  security: [{ bearerAuth: [] }],

  paths: {
    '/api/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Inicia sesión y entrega un token',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('Credenciales') } },
        },
        responses: {
          200: json('Sesión iniciada', ref('Sesion')),
          401: error('Correo o contraseña incorrectos'),
        },
      },
    },

    '/api/publico/ofertas': {
      get: {
        tags: ['Portal público'],
        summary: 'Lista las ofertas publicadas',
        description: 'Solo devuelve ofertas en estado Publicada. No requiere sesión.',
        security: [],
        parameters: [
          {
            name: 'q', in: 'query', schema: { type: 'string' },
            description: 'Busca en el cargo y la descripción',
          },
          {
            name: 'familia', in: 'query', schema: { type: 'string' },
            description: 'Familia de cargo exacta',
          },
          { name: 'ubicacion', in: 'query', schema: { type: 'string' } },
          { name: 'modalidad', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: json('Ofertas publicadas', { type: 'array', items: ref('Oferta') }),
        },
      },
    },

    '/api/publico/ofertas/{id}': {
      get: {
        tags: ['Portal público'],
        summary: 'Detalle de una oferta publicada',
        security: [],
        parameters: [idEnRuta],
        responses: {
          200: json('La oferta', ref('Oferta')),
          404: error('La oferta no existe o no está publicada'),
        },
      },
    },

    '/api/publico/ofertas/{id}/postulaciones': {
      post: {
        tags: ['Portal público'],
        summary: 'Postula a una oferta con el CV',
        description:
          'Crea la postulación, genera una carpeta privada en Google Drive con el '
          + 'código de la postulación, guarda ahí el CV y envía los correos de aviso '
          + 'mediante Resend. Drive y el correo no bloquean el registro: si fallan, '
          + 'la postulación queda guardada igual.',
        security: [],
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['nombre', 'correo'],
                properties: {
                  nombre: { type: 'string' },
                  correo: { type: 'string', format: 'email' },
                  telefono: { type: 'string' },
                  cv: { type: 'string', format: 'binary', description: 'PDF, máximo 10 MB' },
                },
              },
            },
          },
        },
        responses: {
          201: json('Postulación registrada', {
            type: 'object',
            properties: {
              codigo: { type: 'string', example: 'PA-2026-0001' },
              oferta: { type: 'string' },
              mensaje: { type: 'string' },
            },
          }),
          400: error('Faltan datos o el archivo no es PDF'),
          404: error('La oferta no existe o no está publicada'),
          409: error('Esa persona ya postuló a esta oferta'),
        },
      },
    },

    '/api/publico/postulaciones/{codigo}': {
      get: {
        tags: ['Portal público'],
        summary: 'Consulta el estado de una postulación',
        description: 'Devuelve solo el estado. Nunca expone el CV ni la carpeta privada.',
        security: [],
        parameters: [{
          name: 'codigo', in: 'path', required: true,
          schema: { type: 'string' }, example: 'PA-2026-0001',
        }],
        responses: {
          200: json('Estado de la postulación', ref('EstadoPostulacion')),
          404: error('No existe una postulación con ese código'),
        },
      },
    },

    '/api/ofertas': {
      get: {
        tags: ['Ofertas'],
        summary: 'Lista las ofertas en cualquier estado',
        parameters: [{
          name: 'estado', in: 'query',
          schema: { type: 'string', enum: ['Borrador', 'Publicada', 'Cerrada'] },
        }],
        responses: {
          200: json('Las ofertas', { type: 'array', items: ref('Oferta') }),
          401: error('Falta el token o no es válido'),
        },
      },
      post: {
        tags: ['Ofertas'],
        summary: 'Crea una oferta en borrador',
        description: 'Solo el Analista de Reclutamiento. La oferta nace en estado Borrador.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('OfertaNueva') } },
        },
        responses: {
          201: json('Oferta creada', ref('Oferta')),
          400: error('Faltan campos obligatorios o la modalidad no existe'),
          403: error('El rol no gestiona ofertas'),
        },
      },
    },

    '/api/ofertas/{id}': {
      get: {
        tags: ['Ofertas'],
        summary: 'Detalle de una oferta',
        parameters: [idEnRuta],
        responses: {
          200: json('La oferta', ref('Oferta')),
          404: error('No existe'),
        },
      },
      patch: {
        tags: ['Ofertas'],
        summary: 'Edita una oferta',
        description:
          'Solo el Analista. El estado no se cambia por acá: tiene su propio endpoint. '
          + 'Los campos fuera de la lista permitida se ignoran.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('OfertaNueva') } },
        },
        responses: {
          200: json('Oferta actualizada', ref('Oferta')),
          403: error('El rol no gestiona ofertas'),
          404: error('No existe'),
          409: error('Una oferta cerrada ya no se edita'),
        },
      },
      delete: {
        tags: ['Ofertas'],
        summary: 'Elimina una oferta en borrador',
        description: 'Solo el Analista, y solo si la oferta nunca se publicó.',
        parameters: [idEnRuta],
        responses: {
          204: { description: 'Eliminada' },
          403: error('El rol no gestiona ofertas'),
          404: error('No existe'),
          409: error('Solo se eliminan las ofertas en borrador'),
        },
      },
    },

    '/api/ofertas/{id}/estado': {
      patch: {
        tags: ['Ofertas'],
        summary: 'Publica, despublica o cierra una oferta',
        description:
          'Transiciones permitidas: Borrador a Publicada o Cerrada, y Publicada a '
          + 'Borrador o Cerrada. Desde Cerrada no se sale.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['estado'],
                properties: {
                  estado: { type: 'string', enum: ['Borrador', 'Publicada', 'Cerrada'] },
                },
              },
            },
          },
        },
        responses: {
          200: json('Estado cambiado', ref('Oferta')),
          400: error('El estado indicado no existe'),
          403: error('El rol no gestiona ofertas'),
          404: error('No existe'),
          409: error('Transición no permitida'),
        },
      },
    },

    '/api/ofertas/{id}/postulaciones': {
      get: {
        tags: ['Ofertas'],
        summary: 'Postulaciones recibidas por una oferta',
        description: 'Incluye el enlace a la carpeta privada de cada postulante.',
        parameters: [idEnRuta],
        responses: {
          200: json('Las postulaciones', { type: 'array', items: ref('Postulacion') }),
          401: error('Falta el token'),
        },
      },
    },

    '/api/postulaciones/{id}': {
      patch: {
        tags: ['Ofertas'],
        summary: 'Cambia el estado de una postulación o la deriva a evaluación',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  estado: {
                    type: 'string',
                    enum: ['Recibida', 'En revisión', 'Derivada a evaluación', 'Descartada'],
                  },
                  solicitudId: {
                    type: 'string',
                    description: 'Solicitud de evaluación creada a partir de esta postulación',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: json('Postulación actualizada', ref('Postulacion')),
          400: error('El estado indicado no existe'),
          403: error('El rol no gestiona ofertas'),
          404: error('No existe'),
        },
      },
    },

    '/api/evaluadores': {
      get: {
        tags: ['Solicitudes'],
        summary: 'Lista los profesionales evaluadores',
        description: 'Alimenta el desplegable de entrevistador al agendar.',
        responses: {
          200: json('Los evaluadores', { type: 'array', items: ref('Evaluador') }),
          401: error('Falta el token'),
        },
      },
    },

    '/api/candidatos': {
      get: {
        tags: ['Candidatos'],
        summary: 'Lista los candidatos',
        responses: {
          200: json('Los candidatos', { type: 'array', items: ref('Candidato') }),
          401: error('Falta el token'),
        },
      },
    },

    '/api/candidatos/{id}': {
      patch: {
        tags: ['Candidatos'],
        summary: 'Edita la ficha de un candidato',
        description:
          'Solo el Analista. Si cambia el nombre, se renombra también su carpeta en Drive.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('Candidato') } },
        },
        responses: {
          200: json('Candidato actualizado', ref('Candidato')),
          400: error('Datos inválidos'),
          403: error('El rol no edita datos'),
          404: error('No existe'),
        },
      },
    },

    '/api/solicitudes': {
      get: {
        tags: ['Solicitudes'],
        summary: 'Lista las solicitudes de evaluación',
        responses: {
          200: json('Las solicitudes', { type: 'array', items: ref('Solicitud') }),
          401: error('Falta el token'),
        },
      },
      post: {
        tags: ['Solicitudes'],
        summary: 'Crea una solicitud de evaluación',
        description:
          'Solo el Analista. Crea la carpeta del candidato en Drive con las plantillas '
          + 'de su familia de cargo y avisa por correo. Si Drive o Resend fallan, la '
          + 'solicitud se crea igual.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('SolicitudNueva') } },
        },
        responses: {
          201: json('Solicitud creada', ref('Solicitud')),
          400: error('Faltan datos, el correo no es válido, o falta área y cargo actual'),
          403: error('El rol no crea solicitudes'),
        },
      },
    },

    '/api/solicitudes/{id}': {
      patch: {
        tags: ['Solicitudes'],
        summary: 'Mueve la etapa, edita datos o registra la evaluación',
        description:
          'Cada grupo de campos exige su propio permiso: mover etapa es del Analista y '
          + 'del Evaluador, editar datos solo del Analista, y registrar la evaluación '
          + 'solo del Evaluador. Una competencia por debajo de lo esperado exige justificación.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  etapa: { type: 'string' },
                  descartada: { type: 'boolean' },
                  cargo: { type: 'string' },
                  familiaCargo: { type: 'string' },
                  analista: { type: 'string' },
                  fechaEvaluacion: { type: 'string', format: 'date' },
                  categoria: { type: 'string' },
                  observaciones: { type: 'string' },
                  competencias: { type: 'array', items: ref('Competencia') },
                },
              },
            },
          },
        },
        responses: {
          200: json('Solicitud actualizada', ref('Solicitud')),
          400: error('Etapa, categoría o competencias inválidas'),
          403: error('El rol no puede cambiar esos campos'),
          404: error('No existe'),
        },
      },
    },

    '/api/solicitudes/{id}/cv': {
      post: {
        tags: ['Solicitudes'],
        summary: 'Sube el CV a la carpeta del candidato',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['cv'],
                properties: {
                  cv: { type: 'string', format: 'binary', description: 'PDF, máximo 10 MB' },
                },
              },
            },
          },
        },
        responses: {
          201: json('CV subido', {
            type: 'object',
            properties: { nombre: { type: 'string' }, url: { type: 'string' } },
          }),
          400: error('El archivo no es PDF o excede el tamaño'),
          409: error('La solicitud no tiene carpeta en Drive'),
        },
      },
    },

    '/api/solicitudes/{id}/entrevista': {
      post: {
        tags: ['Solicitudes'],
        summary: 'Agenda la entrevista en Google Calendar',
        description:
          'Crea el evento con sala de Google Meet e invita al candidato. El calendario '
          + 'es un apoyo: si falla, la entrevista queda agendada en el sistema igual.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fecha', 'hora', 'entrevistador'],
                properties: {
                  fecha: { type: 'string', format: 'date', example: '2026-12-14' },
                  hora: { type: 'string', example: '15:00' },
                  duracionMin: { type: 'integer', default: 60 },
                  entrevistador: {
                    type: 'string',
                    description: 'Debe ser un profesional evaluador registrado',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: json('Entrevista agendada', ref('Solicitud')),
          400: error('Faltan datos o el entrevistador no es profesional evaluador'),
          403: error('El rol no mueve etapas'),
          404: error('No existe'),
        },
      },
    },

    '/api/solicitudes/{id}/informe': {
      post: {
        tags: ['Solicitudes'],
        summary: 'Genera un borrador de informe con IA',
        description:
          'Devuelve un borrador orientativo a partir de las notas y los niveles por '
          + 'competencia que asignó la profesional evaluadora. El texto es editable y '
          + 'requiere revisión humana: la IA no asigna ni modifica los niveles.',
        parameters: [idEnRuta],
        responses: {
          200: json('Borrador generado', {
            type: 'object',
            properties: { texto: { type: 'string' } },
          }),
          403: error('El rol no registra evaluaciones'),
          409: error('El informe se redacta una vez realizada la entrevista'),
          502: error('El modelo de lenguaje no respondió'),
          503: error('La integración con IA no está configurada'),
        },
      },
    },

    '/api/solicitudes/{id}/informe/drive': {
      post: {
        tags: ['Solicitudes'],
        summary: 'Guarda el informe revisado en Google Drive',
        description: 'Sube el texto ya revisado como documento en la carpeta del candidato.',
        parameters: [idEnRuta],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['texto'],
                properties: { texto: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: json('Informe guardado', ref('Solicitud')),
          403: error('El rol no registra evaluaciones'),
          409: error('La solicitud no tiene carpeta, o la entrevista no se ha realizado'),
          502: error('Drive no respondió'),
        },
      },
    },
  },
}
