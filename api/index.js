import express from 'express'
import cors from 'cors'
import multer from 'multer'
import {
  carpetaDeCandidato, copiarPlantillas, driveActivo, enlaceCarpeta,
  renombrarCarpeta, subirArchivo, subirDocumento,
} from './servicios/google_drive.js'
import { PLANTILLAS } from './plantillas.js'
import { limpiarCompetencias, validarCompetencias } from './competencias.js'
import { avisarCandidato, avisarReclutamiento, correoActivo } from './servicios/resend.js'
import { calendarioActivo, crearEntrevista } from './servicios/google_calendar.js'
import { llmActivo } from './servicios/llm.js'
import { redactarInforme } from './informe.js'
import { bdConfigurada } from './bd/conexion.js'
import { ACCIONES } from './permisos.js'
import {
  autenticar, firmarToken, permitir, permitirCambios, secretoTemporal, verificarClave,
} from './seguridad.js'
import * as bd from './bd/repositorio.js'

const app = express()

app.use(cors())
app.use(express.json())

const ETAPAS = [
  'Evaluación recibida',
  'Entrevista agendada',
  'Entrevista realizada',
  'Informe enviado',
  'Entrevista con jefe de área',
  'Contratación',
]

const CATEGORIAS = ['Recomendado', 'Recomendado con observaciones', 'No recomendado']

// Antes de la entrevista no hay nada que informar.
const MINIMA_INFORME = ETAPAS.indexOf('Entrevista realizada')
const ERROR_PDF = 'El CV debe ser un archivo PDF.'

// El archivo se mantiene en memoria: va directo a Drive sin tocar el disco.
const subida = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, archivo, cb) => {
    if (archivo.mimetype !== 'application/pdf') return cb(new Error(ERROR_PDF))
    cb(null, true)
  },
})

app.post('/api/login', async (req, res) => {
  const { correo, clave } = req.body ?? {}
  if (!correo || !clave) {
    return res.status(400).json({ error: 'Ingresa tu correo y contraseña.' })
  }

  const usuario = await bd.usuarioPorCorreo(correo)
  const valida = await verificarClave(clave, usuario?.claveHash)
  if (!usuario || !valida) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' })
  }

  res.json({
    token: firmarToken(usuario),
    usuario: { correo: usuario.correo, nombre: usuario.nombre, rol: usuario.rol },
  })
})

// Todo lo que sigue exige una sesión válida.
app.use('/api', autenticar)

app.get('/api/evaluadores', async (req, res) => {
  res.json(await bd.listarEvaluadores())
})

app.get('/api/candidatos', async (req, res) => {
  res.json(await bd.listarCandidatos())
})

app.patch('/api/candidatos/:id', permitir(ACCIONES.EDITAR_DATOS), async (req, res) => {
  const { correo, nombre } = req.body

  if (correo && !correo.includes('@')) {
    return res.status(400).json({ error: 'El correo no es válido.' })
  }

  const actualizado = await bd.actualizarCandidato(req.params.id, req.body)
  if (!actualizado) {
    return res.status(404).json({ error: 'Candidato no encontrado.' })
  }

  // La carpeta de Drive lleva el nombre de la persona: si cambia, se renombra.
  if (nombre && driveActivo()) {
    try {
      const carpetaId = await bd.carpetaGuardada(actualizado.id)
      if (carpetaId) await renombrarCarpeta(carpetaId, actualizado.nombre)
    } catch (error) {
      console.error('No se pudo renombrar la carpeta:', error.message)
    }
  }

  res.json(actualizado)
})

app.get('/api/solicitudes', async (req, res) => {
  res.json(await bd.listarSolicitudes())
})

app.post('/api/solicitudes', permitir(ACCIONES.CREAR_SOLICITUD), async (req, res) => {
  const {
    tipo, nombre, correo, familiaCargo, cargo, analista, nombreCv,
    areaActual, cargoActual,
  } = req.body

  if (!nombre || !correo || !familiaCargo || !cargo || !analista) {
    return res.status(400).json({ error: 'Faltan datos obligatorios.' })
  }

  if (!correo.includes('@')) {
    return res.status(400).json({ error: 'El correo no es válido.' })
  }

  if (tipo === 'Interno' && (!areaActual || !cargoActual)) {
    return res.status(400).json({
      error: 'Un movimiento interno requiere área y cargo actual.',
    })
  }

  // Si la persona ya postuló antes, se reutiliza su registro.
  const candidato = await bd.candidatoPorCorreo(req.body)
  const nueva = { candidatoId: candidato.id, cargo, familiaCargo, analista, nombreCv }

  // La carpeta de Drive es opcional: si falla, la solicitud se crea igual.
  if (driveActivo()) {
    try {
      nueva.carpetaId = await carpetaDeCandidato(candidato.nombre)
      nueva.carpetaUrl = enlaceCarpeta(nueva.carpetaId)
      await copiarPlantillas(PLANTILLAS[familiaCargo] ?? [], nueva.carpetaId)
    } catch (error) {
      console.error('Drive no respondió:', error.message)
    }
  }

    const creada = await bd.crearSolicitud(nueva)

  // Los correos son un aviso, no parte del registro: si fallan, la
  // solicitud ya quedó guardada.
  if (correoActivo()) {
    try {
      await Promise.all([avisarCandidato(creada), avisarReclutamiento(creada)])
    } catch (error) {
      console.error('No se pudieron enviar los correos:', error.message)
    }
  }

  res.status(201).json(creada)
})

const permisoCv = permitir(ACCIONES.CREAR_SOLICITUD)

app.post('/api/solicitudes/:id/cv', permisoCv, subida.single('cv'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Falta el archivo del CV.' })
  }

  const solicitud = await bd.obtenerSolicitud(req.params.id)
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada.' })
  }
  if (!solicitud.carpetaId) {
    return res.status(409).json({ error: 'La solicitud no tiene carpeta en Drive.' })
  }

  const archivo = await subirArchivo({
    carpetaId: solicitud.carpetaId,
    nombre: req.file.originalname,
    tipo: req.file.mimetype,
    contenido: req.file.buffer,
  })

  res.status(201).json({ nombre: archivo.name, enlace: archivo.webViewLink })
})
app.post('/api/solicitudes/:id/entrevista', permitir(ACCIONES.MOVER_ETAPA), async (req, res) => {
  const { fecha, hora, duracionMin, entrevistador } = req.body

  if (!fecha || !hora || !entrevistador) {
    return res.status(400).json({ error: 'Faltan la fecha, la hora o el entrevistador.' })
  }

  // Solo un profesional evaluador registrado puede hacer la entrevista.
  const evaluadores = await bd.listarEvaluadores()
  if (!evaluadores.some((e) => e.nombre === entrevistador)) {
    return res.status(400).json({ error: 'El entrevistador debe ser un profesional evaluador.' })
  }

  const solicitud = await bd.obtenerSolicitud(req.params.id)
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada.' })
  }

   // El evento es un apoyo: si el calendario falla, la entrevista igual
   // queda agendada en el sistema.
  let eventoUrl = null
  let meetUrl = null

  if (calendarioActivo()) {
    try {
      const evento = await crearEntrevista({
        solicitud,
        fecha,
        hora,
        duracionMin: Number(duracionMin) || 60,
        entrevistador,
      })
      eventoUrl = evento.eventoUrl
      meetUrl = evento.meetUrl
    } catch (error) {
      console.error('No se pudo crear el evento:', error.message)
    }
  }

  res.json(await bd.agendarEntrevista(req.params.id, {
    fechaEntrevista: `${fecha}T${hora}:00`,
    entrevistador,
    eventoUrl,
    meetUrl,
  }))
})

app.post('/api/solicitudes/:id/informe', permitir(ACCIONES.REGISTRAR_EVALUACION), async (req, res) => {
  if (!llmActivo()) {
    return res.status(503).json({ error: 'La redacción automática no está configurada.' })
  }

  const solicitud = await bd.obtenerSolicitud(req.params.id)
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada.' })
  }
    if (ETAPAS.indexOf(solicitud.etapa) < MINIMA_INFORME) {
      return res.status(409).json({ error: 'El informe se redacta una vez realizada la entrevista.' })
  }

  try {
    res.json({ texto: await redactarInforme(solicitud) })
  } catch (error) {
    res.status(502).json({ error: error.message })
  }
})
app.post('/api/solicitudes/:id/informe/drive', permitir(ACCIONES.REGISTRAR_EVALUACION), async (req, res) => {
  const { texto } = req.body

  if (!texto?.trim()) {
    return res.status(400).json({ error: 'El informe viene vacío.' })
  }

  const solicitud = await bd.obtenerSolicitud(req.params.id)
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada.' })
  }
  if (ETAPAS.indexOf(solicitud.etapa) < MINIMA_INFORME) {
    return res.status(409).json({ error: 'El informe se redacta una vez realizada la entrevista.' })
  }
  if (!solicitud.carpetaId) {
    return res.status(409).json({ error: 'La solicitud todavía no tiene carpeta en Drive.' })
  }

  try {
    const archivo = await subirDocumento({
      carpetaId: solicitud.carpetaId,
      nombre: `Informe psicolaboral - ${solicitud.candidato?.nombre ?? solicitud.id}`,
      contenido: texto,
    })
    res.json(await bd.guardarInformeUrl(req.params.id, archivo.webViewLink))
  } catch (error) {
    res.status(502).json({ error: `No se pudo subir a Drive: ${error.message}` })
  }
})

app.patch('/api/solicitudes/:id', permitirCambios, async (req, res) => {
  const { etapa, categoria, competencias, familiaCargo } = req.body

  if (etapa && !ETAPAS.includes(etapa)) {
    return res.status(400).json({ error: 'La etapa no es válida.' })
  }
  if (categoria && !CATEGORIAS.includes(categoria)) {
    return res.status(400).json({ error: 'La categoría no es válida.' })
  }

  const cambios = { ...req.body }

  // Las competencias dependen de la familia del cargo, por eso se valida contra la solicitud.
  if (competencias !== undefined) {
    const actual = await bd.obtenerSolicitud(req.params.id)
    if (!actual) {
      return res.status(404).json({ error: 'Solicitud no encontrada.' })
    }
    const error = validarCompetencias(competencias, familiaCargo ?? actual.familiaCargo)
    if (error) return res.status(400).json({ error })
    cambios.competencias = limpiarCompetencias(competencias)
  }

  const actualizada = await bd.actualizarSolicitud(req.params.id, cambios)
  if (!actualizada) {
    return res.status(404).json({ error: 'Solicitud no encontrada.' })
  }
  res.json(actualizada)
})

// Cualquier error de la base de datos o de la subida llega aquí
// en vez de botar el servidor.
app.use((error, req, res, next) => {
  console.error(error)
  if (error.code === '23505') {
    return res.status(409).json({ error: 'Ya existe un candidato con ese correo.' })
  }
  if (error instanceof multer.MulterError || error.message === ERROR_PDF) {
    return res.status(400).json({ error: error.message })
  }
  res.status(500).json({ error: 'Error interno del servidor.' })
})

// Las pruebas importan la app sin encender el servidor ni conectarse a la base.
if (!process.env.VITEST) {
  if (!bdConfigurada()) {
    console.error('Falta DATABASE_URL en api/.env. Revisa api/.env.example.')
    process.exit(1)
  }

  app.listen(3000, (error) => {
    if (error) {
      console.error(error.code === 'EADDRINUSE'
        ? 'El puerto 3000 ya está en uso: la API ya está encendida en otra terminal.'
        : error.message)
      process.exit(1)
    }
    console.log('API escuchando en http://localhost:3000')
    console.log('Drive:', driveActivo() ? 'conectado' : 'apagado')
    if (secretoTemporal()) {
      console.warn('Falta JWT_SECRET en api/.env: las sesiones se cerrarán al reiniciar el API.')
    }
  })
}

export default app
