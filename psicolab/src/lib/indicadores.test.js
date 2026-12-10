import { describe, it, expect } from 'vitest'
import { ETAPAS } from '../data/solicitudes'
import { retrasoDe, filtrar, resumen, porEstado, porEvaluador, listaRetrasos, SIN_ASIGNAR } from './indicadores'

const HOY = new Date('2026-12-10T12:00:00')

const SOLICITUDES = [
  { id: '1', etapa: ETAPAS.RECIBIDA, fechaSolicitud: '2026-11-20', familiaCargo: 'Operaciones' },
  { id: '2', etapa: ETAPAS.RECIBIDA, fechaSolicitud: '2026-12-08', familiaCargo: 'Mantención' },
  { id: '3', etapa: ETAPAS.AGENDADA, fechaSolicitud: '2026-12-01', fechaEntrevista: '2026-12-05T10:00:00', entrevistador: 'Paula Herrera', familiaCargo: 'Operaciones' },
  { id: '4', etapa: ETAPAS.REALIZADA, fechaSolicitud: '2026-11-25', fechaEntrevista: '2026-12-08T10:00:00', entrevistador: 'Paula Herrera', familiaCargo: 'Operaciones' },
  { id: '5', etapa: ETAPAS.ENVIADA, fechaSolicitud: '2026-08-01', entrevistador: 'Daniela Fuentes', categoria: 'Recomendado', familiaCargo: 'Mantención' },
  { id: '6', etapa: ETAPAS.RECIBIDA, fechaSolicitud: '2026-10-01', descartada: true, familiaCargo: 'Operaciones' },
]

describe('retrasoDe', () => {
  it('marca una solicitud sin agendar pasado el plazo', () => {
    expect(retrasoDe(SOLICITUDES[0], HOY)).toEqual({ motivo: 'Entrevista sin agendar', dias: 20 })
  })

  it('no marca lo que está dentro del plazo, informado o descartado', () => {
    expect(retrasoDe(SOLICITUDES[1], HOY)).toBeNull()
    expect(retrasoDe(SOLICITUDES[3], HOY)).toBeNull()
    expect(retrasoDe(SOLICITUDES[4], HOY)).toBeNull()
    expect(retrasoDe(SOLICITUDES[5], HOY)).toBeNull()
  })

  it('marca una entrevista que ya pasó y sigue como agendada', () => {
    expect(retrasoDe(SOLICITUDES[2], HOY).motivo).toBe('Entrevista pasada sin registrar')
  })
})

describe('indicadores', () => {
  it('filtra por familia, evaluador y período', () => {
    expect(filtrar(SOLICITUDES, { familia: 'Mantención' }, HOY)).toHaveLength(2)
    expect(filtrar(SOLICITUDES, { evaluador: 'Paula Herrera' }, HOY)).toHaveLength(2)
    expect(filtrar(SOLICITUDES, { evaluador: SIN_ASIGNAR }, HOY)).toHaveLength(3)
    expect(filtrar(SOLICITUDES, { periodo: 30 }, HOY)).toHaveLength(4)
  })

  it('resume totales, informes y atrasos', () => {
    expect(resumen(SOLICITUDES, HOY)).toEqual({ total: 6, enEvaluacion: 4, conInforme: 1, atrasadas: 2 })
  })

  it('cuenta por estado y separa las descartadas', () => {
    const estados = porEstado(SOLICITUDES)
    expect(estados.find((e) => e.etiqueta === ETAPAS.RECIBIDA).total).toBe(2)
    expect(estados.at(-1)).toEqual({ etiqueta: 'Descartadas', total: 1 })
  })

  it('calcula la carga por evaluador e incluye a quien no tiene casos', () => {
    const filas = porEvaluador(SOLICITUDES, ['Paula Herrera', 'Rodrigo Valdés'], HOY)
    expect(filas[0]).toMatchObject({ nombre: 'Paula Herrera', asignadas: 2, alDia: 1, atrasadas: 1, enCurso: 2 })
    expect(filas.find((f) => f.nombre === 'Rodrigo Valdés').asignadas).toBe(0)
    expect(filas.at(-1).nombre).toBe(SIN_ASIGNAR)
  })

  it('ordena los retrasos del más antiguo al más reciente', () => {
    expect(listaRetrasos(SOLICITUDES, HOY).map((r) => r.solicitud.id)).toEqual(['1', '3'])
  })
})