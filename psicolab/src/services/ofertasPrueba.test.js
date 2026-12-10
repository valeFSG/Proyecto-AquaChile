import { describe, it, expect } from 'vitest'
import { obtenerOfertas, obtenerOferta, postular, consultarPostulacion } from './ofertasPrueba'

const cv = new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' })

describe('datos de prueba del portal de ofertas', () => {
  it('lista solo las ofertas publicadas y sin el detalle', async () => {
    const ofertas = await obtenerOfertas()
    expect(ofertas).toHaveLength(6)
    expect(ofertas.some((o) => o.cargo === 'Jefe de Planta')).toBe(false)
    expect(ofertas[0].requisitos).toBeUndefined()
  })

  it('filtra por texto, familia, ubicación y modalidad', async () => {
    expect(await obtenerOfertas({ q: 'electrico' })).toHaveLength(1)
    expect(await obtenerOfertas({ familia: 'Comercial' })).toHaveLength(2)
    expect(await obtenerOfertas({ ubicacion: 'Puerto Montt', modalidad: 'Híbrida' })).toHaveLength(1)
  })

  it('no entrega el detalle de una oferta en borrador', async () => {
    await expect(obtenerOferta('of-07')).rejects.toThrow('no está publicada')
    expect((await obtenerOferta('of-01')).funciones).toHaveLength(3)
  })

  it('entrega un código único y rechaza postular dos veces con el mismo correo', async () => {
    const datos = { nombre: 'Persona Demo', correo: 'demo@correo.cl', telefono: '+56 9 1111 2222', cv }
    const { codigo } = await postular('of-02', datos)
    expect(codigo).toMatch(/^PA-2026-\d{4}$/)
    await expect(postular('of-02', datos)).rejects.toThrow('Ya postulaste')
    expect(await consultarPostulacion(codigo.toLowerCase())).toMatchObject({ codigo, estado: 'Recibida', cargo: 'Eléctrico Industrial' })
  })

  it('rechaza un CV que no es PDF', async () => {
    const otro = new File(['x'], 'cv.docx')
    await expect(postular('of-03', { nombre: 'A', correo: 'a@correo.cl', telefono: '1', cv: otro })).rejects.toThrow('PDF')
  })
})