import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { correoValido } from '../../services/contactos'
import './EditarContacto.css'

type Props = {
  nombre: string
  correo: string
  onGuardar: (correo: string) => Promise<void>
  onCerrar: () => void
}

// Modo editor: correo al que abre un botón de contacto del pie ("Gestión de Calidad", "MASH")
function EditarContacto({ nombre, correo, onGuardar, onCerrar }: Props) {
  const [valor, setValor] = useState(correo)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const limpio = valor.trim()
    if (!correoValido(limpio)) return setError('Escribe un correo válido, por ejemplo nombre@styropek.com.')
    if (limpio === correo) return onCerrar()
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(limpio)
      onCerrar()
    } catch (err) {
      setError((err as Error).message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={`Contacto: ${nombre}`} onCerrar={onCerrar} ancho={440}>
      <form className="editar-contacto" onSubmit={guardar} noValidate>
        <label>
          Correo al que se escribe desde «{nombre}»
          <input
            type="email"
            autoComplete="off"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            data-autofocus
            required
          />
        </label>
        <p className="editar-contacto-ayuda">
          Al pulsar el botón se abre un correo nuevo a esta dirección. Lo ve todo el sitio después de «Publicar
          Cambios».
        </p>
        {error && <p className="editar-contacto-error">{error}</p>}
        <footer>
          <button type="button" className="editar-contacto-cancelar" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="editar-contacto-guardar" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default EditarContacto
