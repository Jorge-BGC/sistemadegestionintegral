import { useEffect, useState } from 'react'
import Icono from '../Icono/Icono'
import { desplazamiento } from '../../utils/desplazamiento'
import './VolverArriba.css'

// A partir de cuántos píxeles bajados aparece el botón (arriba de todo no hace falta)
const UMBRAL = 240

// Botón fijo abajo a la derecha: "Volver al comienzo" sube con una transición hasta arriba de la página
function VolverArriba() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const revisar = () => setVisible(window.scrollY > UMBRAL)
    revisar()
    window.addEventListener('scroll', revisar, { passive: true })
    return () => window.removeEventListener('scroll', revisar)
  }, [])

  return (
    <button
      type="button"
      className={visible ? 'volver-arriba visible' : 'volver-arriba'}
      onClick={() => window.scrollTo({ top: 0, behavior: desplazamiento() })}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <Icono nombre="arriba" />
      Volver al comienzo
    </button>
  )
}

export default VolverArriba
