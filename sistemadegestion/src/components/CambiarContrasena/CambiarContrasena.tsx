import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { CONTRASENA_MINIMA } from '../../services/usuarios'
import './CambiarContrasena.css'

type Props = {
  titulo: string
  // Texto de ayuda arriba del formulario
  aviso?: string
  // La propia: también pide la actual
  pedirActual?: boolean
  onGuardar: (nueva: string, actual: string) => Promise<void>
  onCerrar: () => void
}

// Contraseña nueva (dos veces). La usan "Mi contraseña" (barra del editor) y "Asignar contraseña" (Usuarios).
function CambiarContrasena({ titulo, aviso, pedirActual, onGuardar, onCerrar }: Props) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [listo, setListo] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (nueva.length < CONTRASENA_MINIMA)
      return setError(`La contraseña debe tener al menos ${CONTRASENA_MINIMA} caracteres.`)
    if (nueva !== repetida) return setError('Las dos contraseñas no coinciden.')
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(nueva, actual)
      setListo(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} ancho={400}>
      {listo ? (
        <div className="cambiar-contrasena">
          <p className="cambiar-contrasena-listo" role="status">
            Contraseña guardada.
          </p>
          <button type="button" className="cambiar-contrasena-boton" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      ) : (
        <form className="cambiar-contrasena" onSubmit={enviar}>
          {aviso && <p className="cambiar-contrasena-aviso">{aviso}</p>}
          {pedirActual && (
            <label>
              Contraseña actual
              <input
                type="password"
                autoComplete="current-password"
                value={actual}
                onChange={(e) => setActual(e.target.value)}
                required
              />
            </label>
          )}
          <label>
            Contraseña nueva
            <input
              type="password"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              required
            />
            <small>Al menos {CONTRASENA_MINIMA} caracteres.</small>
          </label>
          <label>
            Repite la contraseña nueva
            <input
              type="password"
              autoComplete="new-password"
              value={repetida}
              onChange={(e) => setRepetida(e.target.value)}
              required
            />
          </label>
          {error && <p className="cambiar-contrasena-error">{error}</p>}
          <button type="submit" className="cambiar-contrasena-boton" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      )}
    </Modal>
  )
}

export default CambiarContrasena
