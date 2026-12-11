import { describe, it, expect } from 'vitest'
import { accionesDeOferta, lineas, formatearRenta, formatearFecha } from './ofertas'

describe('ayudas de ofertas', () => {
  it('ofrece las mismas transiciones que acepta la API', () => {
    expect(accionesDeOferta('Borrador').map((a) => a.estado)).toEqual(['Publicada', 'Cerrada'])
    expect(accionesDeOferta('Publicada').map((a) => a.estado)).toEqual(['Borrador', 'Cerrada'])
    expect(accionesDeOferta('Cerrada')).toEqual([])
  })

  it('separa un texto en líneas sin dejar vacías', () => {
    expect(lineas('Uno\n\n  Dos  \n')).toEqual(['Uno', 'Dos'])
  })

  it('muestra "A convenir" cuando no hay renta', () => {
    expect(formatearRenta(null)).toBe('A convenir')
    expect(formatearRenta(850000)).toBe('$850.000 bruto')
  })

  it('formatea fechas solas y fechas con hora sin perder el día', () => {
    expect(formatearFecha('2026-12-01')).toMatch(/^1 dic/)
    expect(formatearFecha('2026-12-10 12:00:00.123')).toMatch(/^10 dic/)
    expect(formatearFecha('2026-12-10T12:00:00.000Z')).toMatch(/^10 dic/)
    expect(formatearFecha(null)).toBe('—')
  })
})