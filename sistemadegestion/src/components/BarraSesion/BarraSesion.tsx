import { useState } from 'react'
import CambiarContrasena from '../CambiarContrasena/CambiarContrasena'
import MenuPerfil from '../MenuPerfil/MenuPerfil'
import { cambiarMiContrasena } from '../../services/usuarios'
import { usuarioDe } from '../../utils/usuario'
import './BarraSesion.css'

type Props = {
  editor: string
  // Hay cambios en el borrador que todavía no ve el modo lectura
  pendiente: boolean
  publicando: boolean
  error: string | null
  onPublicar: () => void
  onCerrarSesion: () => void
}

// Barra fija en la esquina: solo la ven los editores con sesión iniciada
function BarraSesion({ editor, pendiente, publicando, error, onPublicar, onCerrarSesion }: Props) {
  const usuario = usuarioDe(editor)
  const [contrasena, setContrasena] = useState(false)
  return (
    <div className="barra-sesion-contenedor">
      <div className="barra-sesion">
        {/* Solo el usuario: lo que va antes de "@" (el dominio no se muestra) */}
        <span className="barra-sesion-correo" title={usuario}>
          Editando como {usuario}
        </span>
        <button
          type="button"
          className={pendiente ? 'barra-sesion-publicar pendiente' : 'barra-sesion-publicar'}
          onClick={onPublicar}
          disabled={!pendiente || publicando}
          title={pendiente ? 'Hay cambios que el modo lectura todavía no muestra' : 'No hay cambios por publicar'}
        >
          {pendiente && <span className="barra-sesion-punto" aria-hidden="true" />}
          {publicando ? 'Publicando…' : pendiente ? 'Publicar Cambios' : 'Todo publicado'}
        </button>
        <MenuPerfil usuario={usuario} onContrasena={() => setContrasena(true)} onCerrarSesion={onCerrarSesion} />
      </div>
      {error && <p className="barra-sesion-error">{error}</p>}
      {contrasena && (
        <CambiarContrasena
          titulo="Mi contraseña"
          pedirActual
          onGuardar={(nueva, actual) => cambiarMiContrasena(editor, actual, nueva)}
          onCerrar={() => setContrasena(false)}
        />
      )}
    </div>
  )
}

export default BarraSesion
