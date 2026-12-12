import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FormularioOferta from './FormularioOferta'

const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar como borrador' }))

describe('FormularioOferta', () => {
  it('pide los campos obligatorios y no guarda', async () => {
    const onCrear = vi.fn()
    render(<FormularioOferta onGuardar={onCrear} onCancelar={vi.fn()} />)
    await guardar()
    expect(screen.getByText('Escribe el cargo.')).toBeInTheDocument()
    expect(screen.getByText('Elige la familia de cargo.')).toBeInTheDocument()
    expect(screen.getByText('Escribe la ubicación.')).toBeInTheDocument()
    expect(screen.getByText('Elige la modalidad.')).toBeInTheDocument()
    expect(onCrear).not.toHaveBeenCalled()
  })

  it('envía la oferta con las listas separadas por línea y sin renta como null', async () => {
    const onCrear = vi.fn().mockResolvedValue({})
    render(<FormularioOferta onGuardar={onCrear} onCancelar={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Cargo'), 'Técnico en Refrigeración')
    await userEvent.selectOptions(screen.getByLabelText('Familia de cargo'), 'Mantención')
    await userEvent.type(screen.getByLabelText('Ubicación'), 'Calbuco')
    await userEvent.selectOptions(screen.getByLabelText('Modalidad'), 'Presencial')
    await userEvent.type(screen.getByLabelText(/Requisitos/), 'Título técnico{enter}Licencia B')
    await guardar()
    expect(onCrear).toHaveBeenCalledWith(expect.objectContaining({
      cargo: 'Técnico en Refrigeración', familiaCargo: 'Mantención', vacantes: 1,
      rentaBruta: null, requisitos: ['Título técnico', 'Licencia B'], funciones: [],
    }))
  })

  it('al editar carga los datos de la oferta y envía los cambios', async () => {
    const onGuardar = vi.fn().mockResolvedValue({})
    const oferta = {
      codigo: 'AQ-2026-0001', cargo: 'Operario de Proceso', familiaCargo: 'Operaciones', ubicacion: 'Puerto Montt',
      modalidad: 'Sistema de turnos', vacantes: 4, rentaBruta: 680000, fechaCierre: '2026-12-28',
      descripcion: 'Línea de proceso.', requisitos: ['Enseñanza media completa'], funciones: [], beneficios: ['Casino'],
    }
    render(<FormularioOferta oferta={oferta} onGuardar={onGuardar} onCancelar={vi.fn()} />)
    expect(screen.getByText('Editar AQ-2026-0001')).toBeInTheDocument()
    expect(screen.getByLabelText('Cargo')).toHaveValue('Operario de Proceso')
    expect(screen.getByLabelText(/Requisitos/)).toHaveValue('Enseñanza media completa')

    await userEvent.clear(screen.getByLabelText('Vacantes'))
    await userEvent.type(screen.getByLabelText('Vacantes'), '6')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({
      cargo: 'Operario de Proceso', vacantes: 6, rentaBruta: 680000, fechaCierre: '2026-12-28',
      requisitos: ['Enseñanza media completa'], beneficios: ['Casino'],
    }))
  })
})