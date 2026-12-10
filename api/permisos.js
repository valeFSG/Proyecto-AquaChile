// Mismos roles y acciones que psicolab/src/lib/sesion.js: el front esconde botones, el API decide.
export const ROLES = {
  ANALISTA: 'Analista de Reclutamiento',
  EVALUADOR: 'Profesional Evaluador',
  JEFATURA: 'Jefatura',
}

export const ACCIONES = {
  CREAR_SOLICITUD: 'crearSolicitud',
  EDITAR_DATOS: 'editarDatos',
  MOVER_ETAPA: 'moverEtapa',
  REGISTRAR_EVALUACION: 'registrarEvaluacion',
  VER_INDICADORES: 'verIndicadores',
  GESTIONAR_OFERTAS: 'gestionarOfertas',
}

const PERMISOS = {
  [ROLES.ANALISTA]: [
    ACCIONES.CREAR_SOLICITUD, ACCIONES.EDITAR_DATOS, ACCIONES.MOVER_ETAPA,
    ACCIONES.GESTIONAR_OFERTAS,
  ],
  [ROLES.EVALUADOR]: [ACCIONES.MOVER_ETAPA, ACCIONES.REGISTRAR_EVALUACION],
  [ROLES.JEFATURA]: [ACCIONES.VER_INDICADORES],
}

export function puede(rol, accion) {
  return PERMISOS[rol]?.includes(accion) ?? false
}