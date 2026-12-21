import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './TextoLargo.css'

// Texto largo de una celda: se ven unos renglones y "Ver más" abre el resto (y "Ver menos" lo vuelve a recortar).
// El botón solo aparece si de verdad no cabe. Al imprimir se ve completo. La búsqueda y Excel leen el texto
// completo (el botón no cuenta como texto de la celda).
function TextoLargo({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const [abierto, setAbierto] = useState(false)
  const [recortado, setRecortado] = useState(false)

  // Se vuelve a medir si cambia el ancho de la columna (la ventana, otras filas)
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    const medir = () => {
      if (!el.classList.contains('abierto')) setRecortado(el.scrollHeight > el.clientHeight + 1)
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [children])

  return (
    <>
      <div ref={caja} className={abierto ? 'texto-largo abierto' : 'texto-largo'}>
        {children}
      </div>
      {(recortado || abierto) && (
        <button
          type="button"
          className="texto-largo-boton"
          aria-expanded={abierto}
          onClick={() => setAbierto((a) => !a)}
        >
          {abierto ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </>
  )
}

export default TextoLargo
