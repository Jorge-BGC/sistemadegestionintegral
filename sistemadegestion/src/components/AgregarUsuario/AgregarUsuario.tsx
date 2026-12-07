import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { agregarUsuario, CONTRASENA_MINIMA } from '../../services/usuarios'
import '../CambiarContrasena/CambiarContrasena.css'
import './AgregarUsuario.css'

type Props = {
  onAgregado: () => void
  onCerrar: () => void
}

// Dar acceso a una persona: correo, rol y una contraseña inicial que el administrador le entrega
// (la persona la cambia después en "Mi contraseña"). Si ya tenía cuenta, conserva la suya.
function AgregarUsuario({ onAgregado, onCerrar }: Props) {
  const [email, setEmail] = useState('')
  const [admin, setAdmin] = useState(false)
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<{ existia: boolean } | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (contrasena.length < CONTRASENA_MINIMA)
      return setError(`La contraseña debe tener al menos ${CONTRASENA_MINIMA} caracteres.`)
    setEnviando(true)
    setError(null)
    try {
      setResultado(await agregarUsuario(email, contrasena, admin))
      onAgregado()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  if (resultado) {
    return (
      <Modal titulo="Agregar usuario" onCerrar={onCerrar} ancho={440}>
        <div className="cambiar-contrasena">
          <p className="cambiar-contrasena-listo" role="status">
            {resultado.existia
              ? `${email.trim().toLowerCase()} ya tenía cuenta: ahora tiene acceso y entra con su contraseña de siempre (la que escribiste no se usó). Si no la recuerda, usa «Asignar contraseña».`
              : `Listo: ${email.trim().toLowerCase()} ya puede entrar por la dirección del sitio con #editar al final, con la contraseña que escribiste. Pídele que la cambie en «Mi contraseña».`}
          </p>
          <button type="button" className="cambiar-contrasena-boton" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal titulo="Agregar usuario" onCerrar={onCerrar} ancho={440}>
      <form className="cambiar-contrasena" onSubmit={enviar}>
        <label>
          Correo
          <input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <fieldset className="agregar-usuario-rol">
          <legend>Rol</legend>
          <label>
            <input type="radio" name="rol" checked={!admin} onChange={() => setAdmin(false)} />
            <span>
              <strong>Editor</strong> — captura, crea y publica.
            </span>
          </label>
          <label>
            <input type="radio" name="rol" checked={admin} onChange={() => setAdmin(true)} />
            <span>
              <strong>Administrador</strong> — lo mismo y además administra usuarios.
            </span>
          </label>
        </fieldset>
        <label>
          Contraseña inicial
          <input
            type="text"
            autoComplete="new-password"
            spellCheck={false}
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            required
          />
          <small>Al menos {CONTRASENA_MINIMA} caracteres. Entrégasela a la persona por un medio privado.</small>
        </label>
        {error && <p className="cambiar-contrasena-error">{error}</p>}
        <button type="submit" className="cambiar-contrasena-boton" disabled={enviando}>
          {enviando ? 'Agregando…' : 'Agregar usuario'}
        </button>
      </form>
    </Modal>
  )
}

export default AgregarUsuario
