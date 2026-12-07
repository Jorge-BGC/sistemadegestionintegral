import { useEffect, useRef, useState } from 'react'
import './MenuPerfil.css'

type Props = {
  // Lo que va antes de "@" en el correo
  usuario: string
  onContrasena: () => void
  onCerrarSesion: () => void
}

// Círculo de perfil con la inicial del usuario; al abrirlo muestra quién es, "Mi contraseña" y "Cerrar sesión".
// Se cierra al elegir, al hacer clic fuera o con Escape.
function MenuPerfil({ usuario, onContrasena, onCerrarSesion }: Props) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false)
        boton.current?.focus()
      }
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  const elegir = (accion: () => void) => () => {
    setAbierto(false)
    accion()
  }

  return (
    <div className="menu-perfil" ref={caja}>
      <button
        ref={boton}
        type="button"
        className="menu-perfil-circulo"
        aria-label={`Perfil de ${usuario}`}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title={usuario}
        onClick={() => setAbierto((a) => !a)}
      >
        {usuario.charAt(0).toUpperCase() || '?'}
      </button>
      {abierto && (
        <div className="menu-perfil-lista" role="menu">
          <p className="menu-perfil-usuario">
            <span>Sesión iniciada como</span>
            <strong title={usuario}>{usuario}</strong>
          </p>
          <button type="button" role="menuitem" onClick={elegir(onContrasena)}>
            Mi contraseña
          </button>
          <button type="button" role="menuitem" onClick={elegir(onCerrarSesion)}>
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}

export default MenuPerfil
