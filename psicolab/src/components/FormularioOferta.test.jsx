import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FormularioOferta from './FormularioOferta'

const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar como borrador' }))

describe('FormularioOferta', () => {
  it('pide los campos obligatorios y no guarda', async () => {
    const onCrear = vi.fn()
    render(<FormularioOferta onCrear={onCrear} onCancelar={vi.fn()} />)
    await guardar()
    expect(screen.getByText('Escribe el cargo.')).toBeInTheDocument()
    expect(screen.getByText('Elige la familia de cargo.')).toBeInTheDocument()
    expect(screen.getByText('Escribe la ubicación.')).toBeInTheDocument()
    expect(screen.getByText('Elige la modalidad.')).toBeInTheDocument()
    expect(onCrear).not.toHaveBeenCalled()
  })

  it('envía la oferta con las listas separadas por línea y sin renta como null', async () => {
    const onCrear = vi.fn().mockResolvedValue({})
    render(<FormularioOferta onCrear={onCrear} onCancelar={vi.fn()} />)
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
})