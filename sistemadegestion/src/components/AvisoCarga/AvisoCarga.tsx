import { useState } from 'react'
import './AvisoCarga.css'

type Props = {
  // Qué no se pudo cargar
  mensaje: string
  // Vuelve a intentar la lectura
  onReintentar: () => Promise<void>
}

// Aviso fijo arriba de la pantalla cuando una parte de lo creado desde el sitio no se pudo cargar: lo demás se
// sigue mostrando y se puede reintentar sin recargar la página
function AvisoCarga({ mensaje, onReintentar }: Props) {
  const [reintentando, setReintentando] = useState(false)

  async function reintentar() {
    setReintentando(true)
    try {
      await onReintentar()
    } finally {
      setReintentando(false)
    }
  }

  return (
    <div className="aviso-carga" role="alert">
      <span>{mensaje} Lo demás se muestra normalmente.</span>
      <button type="button" onClick={reintentar} disabled={reintentando}>
        {reintentando ? 'Reintentando…' : 'Reintentar'}
      </button>
    </div>
  )
}

export default AvisoCarga
