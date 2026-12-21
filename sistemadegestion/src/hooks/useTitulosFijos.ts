import { useEffect, useRef } from 'react'

// Distancia mínima entre los títulos y el final de la tabla (para no tapar la última fila)
const MARGEN_FINAL = 48

// Mantiene la fila de títulos de una tabla justo debajo de la franja superior mientras se baja por la página.
// No usa position: sticky porque el contenedor se desplaza a los lados (overflow-x) y eso lo anularía: recorre los
// títulos con --titulos-y (lo aplica TablaRegistros.css) y marca el contenedor con "titulos-fijos" mientras bajan
export function useTitulosFijos<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const contenedor = ref.current
    if (!contenedor) return
    let cuadro = 0
    const ajustar = () => {
      cuadro = 0
      const titulos = contenedor.querySelector('thead')
      if (!titulos) return
      const franja = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alto-encabezado')) || 0
      const caja = contenedor.getBoundingClientRect()
      const tope = Math.max(0, caja.height - titulos.offsetHeight - MARGEN_FINAL)
      const y = Math.round(Math.min(Math.max(0, franja - caja.top), tope))
      contenedor.style.setProperty('--titulos-y', `${y}px`)
      contenedor.classList.toggle('titulos-fijos', y > 0)
    }
    const pedir = () => {
      if (!cuadro) cuadro = requestAnimationFrame(ajustar)
    }
    ajustar()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    // La tabla cambia de alto al cargar, agregar o editar filas
    const observador = new ResizeObserver(pedir)
    observador.observe(contenedor)
    return () => {
      cancelAnimationFrame(cuadro)
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      observador.disconnect()
    }
  }, [])

  return ref
}
