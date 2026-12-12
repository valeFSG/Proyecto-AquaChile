import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import * as bd from './bd/repositorio.js'
import * as ofertas from './bd/repositorio-ofertas.js'
import * as drive from './servicios/google_drive.js'
import * as correo from './servicios/resend.js'
import * as calendario from './servicios/google_calendar.js'
import * as llm from './servicios/llm.js'
import { redactarInforme } from './informe.js'
import { firmarToken } from './seguridad.js'
import { ROLES } from './permisos.js'
import app from './index.js'

// Nada sale a internet ni a Neon: la base y los servicios externos van simulados.
vi.mock('./bd/repositorio.js')
vi.mock('./bd/repositorio-ofertas.js')
vi.mock('./servicios/google_drive.js', () => ({
  driveActivo: vi.fn(() => false),
  carpetaDeCandidato: vi.fn(),
  copiarPlantillas: vi.fn(),
  enlaceCarpeta: vi.fn(),
  renombrarCarpeta: vi.fn(),
  subirArchivo: vi.fn(),
  subirDocumento: vi.fn(),
}))
vi.mock('./servicios/resend.js', () => ({
  correoActivo: vi.fn(() => false), avisarCandidato: vi.fn(), avisarReclutamiento: vi.fn(),
  avisarPostulante: vi.fn(), avisarPostulacionNueva: vi.fn(),
}))
vi.mock('./servicios/google_calendar.js', () => ({
  calendarioActivo: vi.fn(() => false), crearEntrevista: vi.fn(), reprogramarEntrevista: vi.fn(),
}))
vi.mock('./servicios/llm.js', () => ({ llmActivo: vi.fn(() => false) }))
vi.mock('./informe.js', () => ({ redactarInforme: vi.fn() }))

const token = (rol) => `Bearer ${firmarToken({ id: 1, nombre: 'Prueba', correo: 'prueba@aquachile.demo', rol })}`
const ANALISTA = token(ROLES.ANALISTA)
const EVALUADOR = token(ROLES.EVALUADOR)
const JEFATURA = token(ROLES.JEFATURA)

const SOLICITUD_VALIDA = {
  tipo: 'Externo',
  nombre: 'Persona Ficticia',
  correo: 'ficticia@correo.cl',
  familiaCargo: 'Operaciones',
  cargo: 'Operario de Proceso',
  analista: 'Camila Rojas',
}

const COMPETENCIAS_OPERACIONES = [
  { competencia: 'Seguridad y prevención de riesgos', nivel: 'Destacado' },
  { competencia: 'Trabajo en equipo', nivel: 'Satisfactorio' },
  { competencia: 'Orientación a la calidad', nivel: 'En desarrollo', justificacion: 'Revisa poco su trabajo.' },
  { competencia: 'Cumplimiento de procedimientos', nivel: 'Satisfactorio' },
  { competencia: 'Adaptación al cambio', nivel: 'Destacado' },
]

// Por defecto las integraciones externas están apagadas: cada prueba que
// necesite una la enciende a propósito.
beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  drive.driveActivo.mockReturnValue(false)
  correo.correoActivo.mockReturnValue(false)
  calendario.calendarioActivo.mockReturnValue(false)
  llm.llmActivo.mockReturnValue(false)
})

describe('Login y token', () => {
  it('entrega un token con la contraseña correcta', async () => {
    bd.usuarioPorCorreo.mockResolvedValue({
      id: 1, correo: 'analista@aquachile.demo', nombre: 'Camila Rojas',
      rol: ROLES.ANALISTA, claveHash: bcrypt.hashSync('clave-de-prueba', 4),
    })

    const res = await request(app).post('/api/login')
      .send({ correo: 'analista@aquachile.demo', clave: 'clave-de-prueba' })

    expect(res.status).toBe(200)
    expect(res.body.token).toBeTruthy()
    expect(res.body.usuario.rol).toBe(ROLES.ANALISTA)
  })

  it('rechaza una contraseña incorrecta', async () => {
    bd.usuarioPorCorreo.mockResolvedValue({
      id: 1, correo: 'analista@aquachile.demo', nombre: 'Camila Rojas',
      rol: ROLES.ANALISTA, claveHash: bcrypt.hashSync('clave-de-prueba', 4),
    })

    const res = await request(app).post('/api/login')
      .send({ correo: 'analista@aquachile.demo', clave: 'otra' })

    expect(res.status).toBe(401)
  })

  it('rechaza una petición sin token', async () => {
    const res = await request(app).get('/api/solicitudes')
    expect(res.status).toBe(401)
    expect(bd.listarSolicitudes).not.toHaveBeenCalled()
  })

  it('rechaza un token falsificado', async () => {
    const res = await request(app).get('/api/solicitudes').set('Authorization', 'Bearer abc.def.ghi')
    expect(res.status).toBe(401)
  })
})

describe('Permisos por rol', () => {
  it('Jefatura no puede crear solicitudes', async () => {
    const res = await request(app).post('/api/solicitudes')
      .set('Authorization', JEFATURA).send(SOLICITUD_VALIDA)

    expect(res.status).toBe(403)
    expect(bd.crearSolicitud).not.toHaveBeenCalled()
  })

  it('el Evaluador no puede editar los datos de la solicitud', async () => {
    const res = await request(app).patch('/api/solicitudes/1')
      .set('Authorization', EVALUADOR).send({ cargo: 'Otro cargo' })

    expect(res.status).toBe(403)
  })

  it('el Analista no puede registrar la evaluación', async () => {
    const res = await request(app).patch('/api/solicitudes/1')
      .set('Authorization', ANALISTA).send({ categoria: 'Recomendado' })

    expect(res.status).toBe(403)
    expect(bd.actualizarSolicitud).not.toHaveBeenCalled()
  })
})

describe('POST /api/solicitudes', () => {
  const crear = (datos) => request(app).post('/api/solicitudes')
    .set('Authorization', ANALISTA).send(datos)

  it('exige los campos obligatorios', async () => {
    const res = await crear({ ...SOLICITUD_VALIDA, cargo: '' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Faltan datos obligatorios.')
  })

  it('rechaza un correo inválido', async () => {
    const res = await crear({ ...SOLICITUD_VALIDA, correo: 'sin-arroba' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('El correo no es válido.')
  })

  it('exige área y cargo actual a un candidato interno', async () => {
    const res = await crear({ ...SOLICITUD_VALIDA, tipo: 'Interno' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/área y cargo actual/)
  })

  it('crea la solicitud aunque Google Drive falle', async () => {
    drive.driveActivo.mockReturnValue(true)
    drive.carpetaDeCandidato.mockRejectedValue(new Error('Drive caído'))
    bd.candidatoPorCorreo.mockResolvedValue({ id: 'c9', nombre: 'Persona Ficticia' })
    bd.crearSolicitud.mockResolvedValue({ id: '9', cargo: 'Operario de Proceso' })

    const res = await crear(SOLICITUD_VALIDA)

    expect(res.status).toBe(201)
    expect(bd.crearSolicitud).toHaveBeenCalledOnce()
    expect(bd.crearSolicitud.mock.calls[0][0].carpetaId).toBeUndefined()
  })
})

describe('Recursos que no existen', () => {
  it('responde 404 al editar un candidato inexistente', async () => {
    bd.actualizarCandidato.mockResolvedValue(null)

    const res = await request(app).patch('/api/candidatos/no-existe')
      .set('Authorization', ANALISTA).send({ telefono: '+56 9 0000 0000' })

    expect(res.status).toBe(404)
  })

  it('responde 404 al mover una solicitud inexistente', async () => {
    bd.actualizarSolicitud.mockResolvedValue(null)

    const res = await request(app).patch('/api/solicitudes/99')
      .set('Authorization', ANALISTA).send({ etapa: 'Entrevista agendada' })

    expect(res.status).toBe(404)
  })

  it('responde 404 al evaluar una solicitud inexistente', async () => {
    bd.obtenerSolicitud.mockResolvedValue(null)

    const res = await request(app).patch('/api/solicitudes/99')
      .set('Authorization', EVALUADOR).send({ competencias: COMPETENCIAS_OPERACIONES })

    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/solicitudes/:id', () => {
  const actualizar = (cambios) => request(app).patch('/api/solicitudes/1')
    .set('Authorization', EVALUADOR).send(cambios)

  it('rechaza una etapa que no existe', async () => {
    const res = await actualizar({ etapa: 'Etapa inventada' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('La etapa no es válida.')
  })

  it('rechaza una categoría que no existe', async () => {
    const res = await actualizar({ categoria: 'Excelente' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('La categoría no es válida.')
  })

  it('no guarda una competencia negativa sin justificación', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', familiaCargo: 'Operaciones' })
    const sinJustificar = COMPETENCIAS_OPERACIONES.map((c) => ({ ...c, justificacion: undefined }))

    const res = await actualizar({ competencias: sinJustificar })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Falta justificar el nivel de "Orientación a la calidad".')
    expect(bd.actualizarSolicitud).not.toHaveBeenCalled()
  })

  it('guarda las competencias y quita la justificación de los niveles positivos', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', familiaCargo: 'Operaciones' })
    bd.actualizarSolicitud.mockResolvedValue({ id: '1' })
    const conSobrante = COMPETENCIAS_OPERACIONES.map((c) => ({ justificacion: 'sobra', ...c }))

    const res = await actualizar({ competencias: conSobrante })

    expect(res.status).toBe(200)
    const guardadas = bd.actualizarSolicitud.mock.calls[0][1].competencias
    expect(guardadas[0]).toEqual({ competencia: 'Seguridad y prevención de riesgos', nivel: 'Destacado' })
    expect(guardadas[2].justificacion).toBe('Revisa poco su trabajo.')
  })
})

describe('Informe en Drive', () => {
  it('no deja subir el informe antes de realizar la entrevista', async () => {
    bd.obtenerSolicitud.mockResolvedValue({
      id: '1', etapa: 'Entrevista agendada', carpetaId: 'abc',
    })

    const res = await request(app)
      .post('/api/solicitudes/1/informe/drive')
      .set('Authorization', EVALUADOR)
      .send({ texto: 'Informe de prueba.' })

    expect(res.status).toBe(409)
    expect(drive.subirDocumento).not.toHaveBeenCalled()
  })

  it('sube el informe y guarda el enlace', async () => {
    bd.obtenerSolicitud.mockResolvedValue({
      id: '1', etapa: 'Entrevista realizada', carpetaId: 'abc',
      candidato: { nombre: 'Persona Ficticia' },
    })
    drive.subirDocumento.mockResolvedValue({
      webViewLink: 'https://docs.google.com/document/d/xyz',
    })
    bd.guardarInformeUrl.mockResolvedValue({ id: '1', informeUrl: 'https://docs.google.com/document/d/xyz' })

    const res = await request(app)
      .post('/api/solicitudes/1/informe/drive')
      .set('Authorization', EVALUADOR)
      .send({ texto: 'Informe corregido por la profesional.' })

    expect(res.status).toBe(200)
    expect(drive.subirDocumento).toHaveBeenCalledWith(
      expect.objectContaining({ carpetaId: 'abc', contenido: 'Informe corregido por la profesional.' }),
    )
    expect(bd.guardarInformeUrl).toHaveBeenCalledWith('1', 'https://docs.google.com/document/d/xyz')
  })

  it('rechaza al analista, que no registra evaluaciones', async () => {
    const res = await request(app)
      .post('/api/solicitudes/1/informe/drive')
      .set('Authorization', ANALISTA)
      .send({ texto: 'Informe de prueba.' })

    expect(res.status).toBe(403)
  })
})

describe('Evaluadores y entrevista', () => {
  const EVALUADORES = [{ id: 2, nombre: 'Paula Herrera' }, { id: 4, nombre: 'Daniela Fuentes' }]

  it('lista a los profesionales evaluadores', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES)

    const res = await request(app).get('/api/evaluadores').set('Authorization', JEFATURA)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(EVALUADORES)
  })

  it('rechaza un entrevistador que no es profesional evaluador', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES)

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-15', hora: '10:00', duracionMin: 60, entrevistador: 'Persona Inventada' })

    expect(res.status).toBe(400)
    expect(bd.agendarEntrevista).not.toHaveBeenCalled()
  })

  it('agenda la entrevista con un evaluador de la lista', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', candidato: { nombre: 'Persona Ficticia' } })
    bd.agendarEntrevista.mockResolvedValue({ id: '1', entrevistador: 'Daniela Fuentes' })

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-15', hora: '10:00', duracionMin: 60, entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(200)
    expect(bd.agendarEntrevista).toHaveBeenCalledOnce()
  })
})


const OFERTA = {
  id: 'o1', codigo: 'AQ-2026-0001', cargo: 'Operario de Proceso',
  familiaCargo: 'Operaciones', ubicacion: 'Puerto Montt',
  modalidad: 'Sistema de turnos', estado: 'Publicada',
}

describe('Portal público de ofertas', () => {
  it('lista las ofertas publicadas sin pedir token', async () => {
    ofertas.listarOfertasPublicas.mockResolvedValue([OFERTA])

    const res = await request(app).get('/api/publico/ofertas')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
  })

  it('pasa los filtros de búsqueda al repositorio', async () => {
    ofertas.listarOfertasPublicas.mockResolvedValue([])

    await request(app).get('/api/publico/ofertas?q=operario&familia=Operaciones')

    expect(ofertas.listarOfertasPublicas).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'operario', familia: 'Operaciones' }),
    )
  })

  it('no muestra una oferta que no está publicada', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(null)

    expect((await request(app).get('/api/publico/ofertas/o9')).status).toBe(404)
  })

  it('exige el nombre y el correo para postular', async () => {
    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia')

    expect(res.status).toBe(400)
  })

  it('registra la postulación y devuelve el código de seguimiento', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)
    ofertas.crearPostulacion.mockResolvedValue({ id: 'p1', codigo: 'PA-2026-0001' })

    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')

    expect(res.status).toBe(201)
    expect(res.body.codigo).toBe('PA-2026-0001')
  })

  it('rechaza una segunda postulación a la misma oferta', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)
    ofertas.crearPostulacion.mockRejectedValue(
      Object.assign(new Error('duplicada'), { code: '23505' }),
    )

    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')

    expect(res.status).toBe(409)
  })

  it('la consulta pública no expone el CV ni la carpeta', async () => {
    ofertas.postulacionPorCodigo.mockResolvedValue({
      codigo: 'PA-2026-0001', cargo: 'Operario de Proceso', estado: 'Recibida', fecha: '2026-12-10',
    })

    const res = await request(app).get('/api/publico/postulaciones/PA-2026-0001')

    expect(res.status).toBe(200)
    expect(res.body.carpetaUrl).toBeUndefined()
    expect(res.body.nombreCv).toBeUndefined()
  })
})

describe('Gestión de ofertas', () => {
  it('exige sesión para ver las ofertas internas', async () => {
    expect((await request(app).get('/api/ofertas')).status).toBe(401)
  })

  it('Jefatura no puede crear ofertas', async () => {
    const res = await request(app).post('/api/ofertas').set('Authorization', JEFATURA)
      .send({ cargo: 'X', familiaCargo: 'Operaciones', ubicacion: 'Puerto Montt', modalidad: 'Remota' })

    expect(res.status).toBe(403)
  })

  it('rechaza una modalidad que no existe', async () => {
    const res = await request(app).post('/api/ofertas').set('Authorization', ANALISTA)
      .send({ cargo: 'X', familiaCargo: 'Operaciones', ubicacion: 'Puerto Montt', modalidad: 'Teletrabajo' })

    expect(res.status).toBe(400)
  })

  it('crea la oferta en borrador a nombre de quien la crea', async () => {
    ofertas.crearOferta.mockResolvedValue({ ...OFERTA, estado: 'Borrador' })

    const res = await request(app).post('/api/ofertas').set('Authorization', ANALISTA)
      .send({ cargo: 'Operario de Proceso', familiaCargo: 'Operaciones',
        ubicacion: 'Puerto Montt', modalidad: 'Sistema de turnos' })

    expect(res.status).toBe(201)
    expect(ofertas.crearOferta).toHaveBeenCalledWith(
      expect.objectContaining({ creadaPor: 'Prueba' }),
    )
  })

  it('publica una oferta que está en borrador', async () => {
    ofertas.obtenerOferta.mockResolvedValue({ ...OFERTA, estado: 'Borrador' })
    ofertas.cambiarEstadoOferta.mockResolvedValue({ ...OFERTA, estado: 'Publicada' })

    const res = await request(app).patch('/api/ofertas/o1/estado')
      .set('Authorization', ANALISTA).send({ estado: 'Publicada' })

    expect(res.status).toBe(200)
    expect(res.body.estado).toBe('Publicada')
  })

  it('no deja reabrir una oferta cerrada', async () => {
    ofertas.obtenerOferta.mockResolvedValue({ ...OFERTA, estado: 'Cerrada' })

    const res = await request(app).patch('/api/ofertas/o1/estado')
      .set('Authorization', ANALISTA).send({ estado: 'Publicada' })

    expect(res.status).toBe(409)
  })

  it('no deja editar una oferta cerrada', async () => {
    ofertas.obtenerOferta.mockResolvedValue({ ...OFERTA, estado: 'Cerrada' })

    const res = await request(app).patch('/api/ofertas/o1')
      .set('Authorization', ANALISTA).send({ vacantes: 5 })

    expect(res.status).toBe(409)
  })

  it('solo elimina ofertas en borrador', async () => {
    ofertas.obtenerOferta.mockResolvedValue(OFERTA)

    const res = await request(app).delete('/api/ofertas/o1').set('Authorization', ANALISTA)

    expect(res.status).toBe(409)
    expect(ofertas.eliminarOferta).not.toHaveBeenCalled()
  })

  it('rechaza un estado de postulación que no existe', async () => {
    const res = await request(app).patch('/api/postulaciones/p1')
      .set('Authorization', ANALISTA).send({ estado: 'Contratado' })

    expect(res.status).toBe(400)
  })
})
describe('Login, casos que faltaban', () => {
  it('exige el correo y la contraseña', async () => {
    const res = await request(app).post('/api/login').send({ correo: 'a@b.cl' })

    expect(res.status).toBe(400)
    expect(bd.usuarioPorCorreo).not.toHaveBeenCalled()
  })
})

describe('Portal público, camino completo', () => {
  it('muestra el detalle de una oferta publicada', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)

    const res = await request(app).get('/api/publico/ofertas/o1')

    expect(res.status).toBe(200)
    expect(res.body.codigo).toBe('AQ-2026-0001')
  })

  it('guarda el CV en una carpeta privada y avisa por correo', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)
    ofertas.crearPostulacion.mockResolvedValue({ id: 'p1', codigo: 'PA-2026-0001' })
    ofertas.guardarCarpetaPostulacion.mockResolvedValue({
      id: 'p1', codigo: 'PA-2026-0001', carpetaUrl: 'https://drive/pa1',
    })
    drive.driveActivo.mockReturnValue(true)
    drive.carpetaDeCandidato.mockResolvedValue('carpeta-1')
    drive.enlaceCarpeta.mockReturnValue('https://drive/pa1')
    correo.correoActivo.mockReturnValue(true)

    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')
      .attach('cv', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' })

    expect(res.status).toBe(201)
    expect(drive.carpetaDeCandidato).toHaveBeenCalledWith('PA-2026-0001 - Ana Ficticia')
    expect(drive.subirArchivo).toHaveBeenCalled()
    expect(correo.avisarPostulante).toHaveBeenCalled()
    expect(correo.avisarPostulacionNueva).toHaveBeenCalled()
  })

  it('registra la postulación aunque Drive falle', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)
    ofertas.crearPostulacion.mockResolvedValue({ id: 'p1', codigo: 'PA-2026-0001' })
    drive.driveActivo.mockReturnValue(true)
    drive.carpetaDeCandidato.mockRejectedValue(new Error('Drive caído'))

    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')
      .attach('cv', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' })

    expect(res.status).toBe(201)
    expect(res.body.codigo).toBe('PA-2026-0001')
  })

  it('registra la postulación aunque el correo falle', async () => {
    ofertas.obtenerOfertaPublica.mockResolvedValue(OFERTA)
    ofertas.crearPostulacion.mockResolvedValue({ id: 'p1', codigo: 'PA-2026-0001' })
    correo.correoActivo.mockReturnValue(true)
    correo.avisarPostulante.mockRejectedValue(new Error('Resend rechazó el destinatario'))

    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')

    expect(res.status).toBe(201)
  })

  it('rechaza un CV que no es PDF', async () => {
    const res = await request(app).post('/api/publico/ofertas/o1/postulaciones')
      .field('nombre', 'Ana Ficticia').field('correo', 'ana@correo.cl')
      .attach('cv', Buffer.from('hola'), { filename: 'cv.txt', contentType: 'text/plain' })

    expect(res.status).toBe(400)
  })

  it('responde 404 si el código de postulación no existe', async () => {
    ofertas.postulacionPorCodigo.mockResolvedValue(null)

    expect((await request(app).get('/api/publico/postulaciones/PA-9999')).status).toBe(404)
  })
})

describe('Ofertas, caminos que faltaban', () => {
  it('lista las ofertas filtrando por estado', async () => {
    ofertas.listarOfertas.mockResolvedValue([OFERTA])

    const res = await request(app).get('/api/ofertas?estado=Publicada')
      .set('Authorization', ANALISTA)

    expect(res.status).toBe(200)
    expect(ofertas.listarOfertas).toHaveBeenCalledWith('Publicada')
  })

  it('muestra el detalle de una oferta', async () => {
    ofertas.obtenerOferta.mockResolvedValue(OFERTA)

    const res = await request(app).get('/api/ofertas/o1').set('Authorization', ANALISTA)

    expect(res.status).toBe(200)
  })

  it('responde 404 al pedir una oferta que no existe', async () => {
    ofertas.obtenerOferta.mockResolvedValue(null)

    expect((await request(app).get('/api/ofertas/o9').set('Authorization', ANALISTA)).status).toBe(404)
  })

  it('edita una oferta publicada', async () => {
    ofertas.obtenerOferta.mockResolvedValue(OFERTA)
    ofertas.actualizarOferta.mockResolvedValue({ ...OFERTA, vacantes: 6 })

    const res = await request(app).patch('/api/ofertas/o1')
      .set('Authorization', ANALISTA).send({ vacantes: 6 })

    expect(res.status).toBe(200)
    expect(res.body.vacantes).toBe(6)
  })

  it('rechaza una modalidad inválida al editar', async () => {
    ofertas.obtenerOferta.mockResolvedValue(OFERTA)

    const res = await request(app).patch('/api/ofertas/o1')
      .set('Authorization', ANALISTA).send({ modalidad: 'Teletrabajo' })

    expect(res.status).toBe(400)
  })

  it('responde 404 al editar una oferta que no existe', async () => {
    ofertas.obtenerOferta.mockResolvedValue(null)

    const res = await request(app).patch('/api/ofertas/o9')
      .set('Authorization', ANALISTA).send({ vacantes: 2 })

    expect(res.status).toBe(404)
  })

  it('rechaza un estado que no existe', async () => {
    const res = await request(app).patch('/api/ofertas/o1/estado')
      .set('Authorization', ANALISTA).send({ estado: 'Pausada' })

    expect(res.status).toBe(400)
  })

  it('responde 404 al cambiar el estado de una oferta que no existe', async () => {
    ofertas.obtenerOferta.mockResolvedValue(null)

    const res = await request(app).patch('/api/ofertas/o9/estado')
      .set('Authorization', ANALISTA).send({ estado: 'Publicada' })

    expect(res.status).toBe(404)
  })

  it('elimina una oferta en borrador', async () => {
    ofertas.obtenerOferta.mockResolvedValue({ ...OFERTA, estado: 'Borrador' })

    const res = await request(app).delete('/api/ofertas/o1').set('Authorization', ANALISTA)

    expect(res.status).toBe(204)
    expect(ofertas.eliminarOferta).toHaveBeenCalledWith('o1')
  })

  it('responde 404 al eliminar una oferta que no existe', async () => {
    ofertas.obtenerOferta.mockResolvedValue(null)

    expect((await request(app).delete('/api/ofertas/o9').set('Authorization', ANALISTA)).status).toBe(404)
  })

  it('lista las postulaciones de una oferta', async () => {
    ofertas.listarPostulaciones.mockResolvedValue([{ id: 'p1', codigo: 'PA-2026-0001' }])

    const res = await request(app).get('/api/ofertas/o1/postulaciones')
      .set('Authorization', ANALISTA)

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
  })

  it('deriva una postulación a evaluación', async () => {
    ofertas.actualizarPostulacion.mockResolvedValue({
      id: 'p1', estado: 'Derivada a evaluación', solicitudId: 's1',
    })

    const res = await request(app).patch('/api/postulaciones/p1')
      .set('Authorization', ANALISTA)
      .send({ estado: 'Derivada a evaluación', solicitudId: 's1' })

    expect(res.status).toBe(200)
    expect(res.body.solicitudId).toBe('s1')
  })

  it('responde 404 al actualizar una postulación que no existe', async () => {
    ofertas.actualizarPostulacion.mockResolvedValue(null)

    const res = await request(app).patch('/api/postulaciones/p9')
      .set('Authorization', ANALISTA).send({ estado: 'Descartada' })

    expect(res.status).toBe(404)
  })
})

describe('Candidatos y solicitudes, caminos completos', () => {
  it('lista los candidatos', async () => {
    bd.listarCandidatos.mockResolvedValue([{ id: 'c1', nombre: 'Persona Ficticia' }])

    const res = await request(app).get('/api/candidatos').set('Authorization', ANALISTA)

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
  })

  it('rechaza un correo sin arroba al editar el candidato', async () => {
    const res = await request(app).patch('/api/candidatos/c1')
      .set('Authorization', ANALISTA).send({ correo: 'sinarroba' })

    expect(res.status).toBe(400)
    expect(bd.actualizarCandidato).not.toHaveBeenCalled()
  })

  it('renombra la carpeta de Drive cuando cambia el nombre', async () => {
    bd.actualizarCandidato.mockResolvedValue({ id: 'c1', nombre: 'Nombre Nuevo' })
    bd.carpetaGuardada.mockResolvedValue('carpeta-1')
    drive.driveActivo.mockReturnValue(true)

    const res = await request(app).patch('/api/candidatos/c1')
      .set('Authorization', ANALISTA).send({ nombre: 'Nombre Nuevo' })

    expect(res.status).toBe(200)
    expect(drive.renombrarCarpeta).toHaveBeenCalledWith('carpeta-1', 'Nombre Nuevo')
  })

  it('actualiza el candidato aunque Drive no pueda renombrar', async () => {
    bd.actualizarCandidato.mockResolvedValue({ id: 'c1', nombre: 'Nombre Nuevo' })
    bd.carpetaGuardada.mockRejectedValue(new Error('Drive caído'))
    drive.driveActivo.mockReturnValue(true)

    const res = await request(app).patch('/api/candidatos/c1')
      .set('Authorization', ANALISTA).send({ nombre: 'Nombre Nuevo' })

    expect(res.status).toBe(200)
  })

  it('lista las solicitudes', async () => {
    bd.listarSolicitudes.mockResolvedValue([{ id: '1' }])

    const res = await request(app).get('/api/solicitudes').set('Authorization', ANALISTA)

    expect(res.status).toBe(200)
  })

  it('crea la solicitud con carpeta en Drive y avisa por correo', async () => {
    bd.candidatoPorCorreo.mockResolvedValue({ id: 'c1', nombre: 'Persona Ficticia' })
    bd.crearSolicitud.mockResolvedValue({ id: '1', cargo: 'Operario de Proceso' })
    drive.driveActivo.mockReturnValue(true)
    drive.carpetaDeCandidato.mockResolvedValue('carpeta-1')
    drive.enlaceCarpeta.mockReturnValue('https://drive/c1')
    correo.correoActivo.mockReturnValue(true)

    const res = await request(app).post('/api/solicitudes')
      .set('Authorization', ANALISTA).send(SOLICITUD_VALIDA)

    expect(res.status).toBe(201)
    expect(drive.copiarPlantillas).toHaveBeenCalled()
    expect(correo.avisarCandidato).toHaveBeenCalled()
    expect(correo.avisarReclutamiento).toHaveBeenCalled()
  })

  it('crea la solicitud aunque el correo falle', async () => {
    bd.candidatoPorCorreo.mockResolvedValue({ id: 'c1', nombre: 'Persona Ficticia' })
    bd.crearSolicitud.mockResolvedValue({ id: '1' })
    correo.correoActivo.mockReturnValue(true)
    correo.avisarCandidato.mockRejectedValue(new Error('Resend rechazó el destinatario'))

    const res = await request(app).post('/api/solicitudes')
      .set('Authorization', ANALISTA).send(SOLICITUD_VALIDA)

    expect(res.status).toBe(201)
  })

  it('guarda las competencias y responde con la solicitud', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', familiaCargo: 'Operaciones' })
    bd.actualizarSolicitud.mockResolvedValue({ id: '1', etapa: 'Entrevista realizada' })

    const res = await request(app).patch('/api/solicitudes/1')
      .set('Authorization', EVALUADOR).send({ competencias: COMPETENCIAS_OPERACIONES })

    expect(res.status).toBe(200)
    expect(res.body.etapa).toBe('Entrevista realizada')
  })
})

describe('Subida del CV', () => {
  it('exige el archivo', async () => {
    const res = await request(app).post('/api/solicitudes/1/cv').set('Authorization', ANALISTA)

    expect(res.status).toBe(400)
  })

  it('responde 404 si la solicitud no existe', async () => {
    bd.obtenerSolicitud.mockResolvedValue(null)

    const res = await request(app).post('/api/solicitudes/9/cv').set('Authorization', ANALISTA)
      .attach('cv', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' })

    expect(res.status).toBe(404)
  })

  it('responde 409 si la solicitud no tiene carpeta', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1' })

    const res = await request(app).post('/api/solicitudes/1/cv').set('Authorization', ANALISTA)
      .attach('cv', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' })

    expect(res.status).toBe(409)
  })

  it('sube el CV a la carpeta del candidato', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', carpetaId: 'carpeta-1' })
    drive.subirArchivo.mockResolvedValue({ name: 'cv.pdf', webViewLink: 'https://drive/cv' })

    const res = await request(app).post('/api/solicitudes/1/cv').set('Authorization', ANALISTA)
      .attach('cv', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' })

    expect(res.status).toBe(201)
    expect(res.body.enlace).toBe('https://drive/cv')
  })
})

describe('Entrevista con Calendar y Meet', () => {
  const LISTA_EVALUADORES = [{ id: 2, nombre: 'Paula Herrera' }, { id: 4, nombre: 'Daniela Fuentes' }]

  it('guarda el enlace de Meet que devuelve el calendario', async () => {
    bd.listarEvaluadores.mockResolvedValue(LISTA_EVALUADORES)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', candidato: { nombre: 'Persona Ficticia' } })
    bd.agendarEntrevista.mockResolvedValue({ id: '1', meetUrl: 'https://meet.google.com/abc-defg-hij' })
    calendario.calendarioActivo.mockReturnValue(true)
    calendario.crearEntrevista.mockResolvedValue({
      eventoUrl: 'https://calendar.google.com/evento',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    })

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-15', hora: '15:00', duracionMin: 45, entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(200)
    expect(bd.agendarEntrevista).toHaveBeenCalledWith('1', expect.objectContaining({
      eventoUrl: 'https://calendar.google.com/evento',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    }))
  })

  it('agenda igual si el calendario falla, pero sin enlaces', async () => {
    bd.listarEvaluadores.mockResolvedValue(LISTA_EVALUADORES)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', candidato: { nombre: 'Persona Ficticia' } })
    bd.agendarEntrevista.mockResolvedValue({ id: '1' })
    calendario.calendarioActivo.mockReturnValue(true)
    calendario.crearEntrevista.mockRejectedValue(new Error('Google no respondió'))

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-15', hora: '15:00', entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(200)
    expect(bd.agendarEntrevista).toHaveBeenCalledWith('1', expect.objectContaining({
      eventoUrl: null, meetUrl: null,
    }))
  })

  it('responde 404 si la solicitud no existe', async () => {
    bd.listarEvaluadores.mockResolvedValue(LISTA_EVALUADORES)
    bd.obtenerSolicitud.mockResolvedValue(null)

    const res = await request(app).post('/api/solicitudes/9/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-15', hora: '15:00', entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(404)
  })
})

describe('Borrador de informe con IA', () => {
  it('avisa si la integración de IA no está configurada', async () => {
    const res = await request(app).post('/api/solicitudes/1/informe').set('Authorization', EVALUADOR)

    expect(res.status).toBe(503)
  })

  it('responde 404 si la solicitud no existe', async () => {
    llm.llmActivo.mockReturnValue(true)
    bd.obtenerSolicitud.mockResolvedValue(null)

    const res = await request(app).post('/api/solicitudes/9/informe').set('Authorization', EVALUADOR)

    expect(res.status).toBe(404)
  })

  it('no redacta antes de que la entrevista se realice', async () => {
    llm.llmActivo.mockReturnValue(true)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', etapa: 'Entrevista agendada' })

    const res = await request(app).post('/api/solicitudes/1/informe').set('Authorization', EVALUADOR)

    expect(res.status).toBe(409)
    expect(redactarInforme).not.toHaveBeenCalled()
  })

  it('devuelve el borrador para que la evaluadora lo revise', async () => {
    llm.llmActivo.mockReturnValue(true)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', etapa: 'Entrevista realizada' })
    redactarInforme.mockResolvedValue('Borrador del informe.')

    const res = await request(app).post('/api/solicitudes/1/informe').set('Authorization', EVALUADOR)

    expect(res.status).toBe(200)
    expect(res.body.texto).toBe('Borrador del informe.')
  })

  it('responde 502 si el modelo falla', async () => {
    llm.llmActivo.mockReturnValue(true)
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', etapa: 'Entrevista realizada' })
    redactarInforme.mockRejectedValue(new Error('El modelo no respondió'))

    const res = await request(app).post('/api/solicitudes/1/informe').set('Authorization', EVALUADOR)

    expect(res.status).toBe(502)
  })
})

describe('Informe revisado en Drive', () => {
  it('rechaza un informe vacío', async () => {
    const res = await request(app).post('/api/solicitudes/1/informe/drive')
      .set('Authorization', EVALUADOR).send({ texto: '   ' })

    expect(res.status).toBe(400)
  })

  it('responde 404 si la solicitud no existe', async () => {
    bd.obtenerSolicitud.mockResolvedValue(null)

    const res = await request(app).post('/api/solicitudes/9/informe/drive')
      .set('Authorization', EVALUADOR).send({ texto: 'Informe revisado.' })

    expect(res.status).toBe(404)
  })

  it('responde 409 si la solicitud no tiene carpeta', async () => {
    bd.obtenerSolicitud.mockResolvedValue({ id: '1', etapa: 'Entrevista realizada' })

    const res = await request(app).post('/api/solicitudes/1/informe/drive')
      .set('Authorization', EVALUADOR).send({ texto: 'Informe revisado.' })

    expect(res.status).toBe(409)
  })

  it('responde 502 si Drive falla al subir', async () => {
    bd.obtenerSolicitud.mockResolvedValue({
      id: '1', etapa: 'Entrevista realizada', carpetaId: 'carpeta-1',
    })
    drive.subirDocumento.mockRejectedValue(new Error('Drive caído'))

    const res = await request(app).post('/api/solicitudes/1/informe/drive')
      .set('Authorization', EVALUADOR).send({ texto: 'Informe revisado.' })

    expect(res.status).toBe(502)
  })
})

describe('Manejo de errores', () => {
  it('traduce el correo duplicado de la base a un 409', async () => {
    bd.candidatoPorCorreo.mockRejectedValue(
      Object.assign(new Error('duplicado'), { code: '23505' }),
    )

    const res = await request(app).post('/api/solicitudes')
      .set('Authorization', ANALISTA).send(SOLICITUD_VALIDA)

    expect(res.status).toBe(409)
  })

  it('responde 500 ante un error inesperado sin botar el servidor', async () => {
    bd.listarSolicitudes.mockRejectedValue(new Error('la base se cayó'))

    const res = await request(app).get('/api/solicitudes').set('Authorization', ANALISTA)

    expect(res.status).toBe(500)
    expect(res.body.error).toBe('Error interno del servidor.')
  })
})

describe('Reprogramar la entrevista', () => {
  const EVALUADORES_REPRO = [{ id: 2, nombre: 'Paula Herrera' }, { id: 4, nombre: 'Daniela Fuentes' }]

  const AGENDADA = {
    id: '1',
    etapa: 'Entrevista agendada',
    candidato: { nombre: 'Persona Ficticia' },
    eventoId: 'evt-123',
    eventoUrl: 'https://calendar.google.com/evento',
    meetUrl: 'https://meet.google.com/abc-defg-hij',
  }

  it('mueve el evento existente en vez de crear uno nuevo', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES_REPRO)
    bd.obtenerSolicitud.mockResolvedValue(AGENDADA)
    bd.agendarEntrevista.mockResolvedValue({ ...AGENDADA, fechaEntrevista: '2026-12-18T10:00:00' })
    calendario.calendarioActivo.mockReturnValue(true)
    calendario.reprogramarEntrevista.mockResolvedValue({
      eventoId: 'evt-123',
      eventoUrl: 'https://calendar.google.com/evento',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    })

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-18', hora: '10:00', entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(200)
    expect(calendario.reprogramarEntrevista).toHaveBeenCalledWith(
      expect.objectContaining({ eventoId: 'evt-123', fecha: '2026-12-18', hora: '10:00' }),
    )
    expect(calendario.crearEntrevista).not.toHaveBeenCalled()
  })

  it('conserva la sala de Meet al reprogramar', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES_REPRO)
    bd.obtenerSolicitud.mockResolvedValue(AGENDADA)
    bd.agendarEntrevista.mockResolvedValue(AGENDADA)
    calendario.calendarioActivo.mockReturnValue(true)
    calendario.reprogramarEntrevista.mockResolvedValue({
      eventoId: 'evt-123',
      eventoUrl: 'https://calendar.google.com/evento',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    })

    await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-18', hora: '10:00', entrevistador: 'Daniela Fuentes' })

    expect(bd.agendarEntrevista).toHaveBeenCalledWith('1', expect.objectContaining({
      eventoId: 'evt-123',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    }))
  })

  it('no pierde los enlaces guardados si el calendario falla al reprogramar', async () => {
    bd.listarEvaluadores.mockResolvedValue(EVALUADORES_REPRO)
    bd.obtenerSolicitud.mockResolvedValue(AGENDADA)
    bd.agendarEntrevista.mockResolvedValue(AGENDADA)
    calendario.calendarioActivo.mockReturnValue(true)
    calendario.reprogramarEntrevista.mockRejectedValue(new Error('Google no respondió'))

    const res = await request(app).post('/api/solicitudes/1/entrevista')
      .set('Authorization', ANALISTA)
      .send({ fecha: '2026-12-18', hora: '10:00', entrevistador: 'Daniela Fuentes' })

    expect(res.status).toBe(200)
    expect(bd.agendarEntrevista).toHaveBeenCalledWith('1', expect.objectContaining({
      eventoId: 'evt-123',
      eventoUrl: 'https://calendar.google.com/evento',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    }))
  })
})
