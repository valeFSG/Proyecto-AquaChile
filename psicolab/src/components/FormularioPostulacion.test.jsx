import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FormularioPostulacion from './FormularioPostulacion'

const enviar = () => userEvent.click(screen.getByRole('button', { name: 'Enviar postulación' }))

async function completar({ cv = new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' }) } = {}) {
  await userEvent.type(screen.getByLabelText('Nombre completo'), 'Persona Demo')
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'demo@correo.cl')
  await userEvent.type(screen.getByLabelText('Teléfono'), '+56 9 1111 2222')
  await userEvent.upload(screen.getByLabelText(/Curriculum vitae/), cv, { applyAccept: false })
  await userEvent.click(screen.getByRole('checkbox'))
}

describe('FormularioPostulacion', () => {
  it('muestra los errores si se envía vacío y no postula', async () => {
    const onPostular = vi.fn()
    render(<FormularioPostulacion onPostular={onPostular} />)
    await enviar()
    expect(screen.getByText('Escribe tu nombre completo.')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu correo.')).toBeInTheDocument()
    expect(screen.getByText('Adjunta tu CV.')).toBeInTheDocument()
    expect(screen.getByText('Debes aceptar para enviar tu postulación.')).toBeInTheDocument()
    expect(onPostular).not.toHaveBeenCalled()
  })

  it('rechaza un CV que no es PDF', async () => {
    render(<FormularioPostulacion onPostular={vi.fn()} />)
    await completar({ cv: new File(['x'], 'cv.docx') })
    await enviar()
    expect(screen.getByText('El CV debe ser un archivo PDF.')).toBeInTheDocument()
  })

  it('envía los datos cuando el formulario es válido', async () => {
    const onPostular = vi.fn().mockResolvedValue({})
    render(<FormularioPostulacion onPostular={onPostular} />)
    await completar()
    await enviar()
    expect(onPostular).toHaveBeenCalledWith(expect.objectContaining({
      nombre: 'Persona Demo', correo: 'demo@correo.cl', telefono: '+56 9 1111 2222',
    }))
  })

  it('muestra el error que devuelve el servidor', async () => {
    render(<FormularioPostulacion onPostular={vi.fn().mockRejectedValue(new Error('Ya postulaste a esta oferta con ese correo.'))} />)
    await completar()
    await enviar()
    expect(await screen.findByText('Ya postulaste a esta oferta con ese correo.')).toBeInTheDocument()
  })
})