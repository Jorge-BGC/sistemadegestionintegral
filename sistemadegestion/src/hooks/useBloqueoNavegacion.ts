import { useEffect, useSyncExternalStore } from 'react'

// Pantallas con algo a medias (una fila en edición, una tabla guardándose, el Modo editor activo) bloquean la
// ruta de la franja superior y el logo, igual que ya bloquean su flecha de "Volver": así no se pierde lo escrito
const bloqueos = new Set<symbol>()
const avisos = new Set<() => void>()
const avisar = () => avisos.forEach((f) => f())

// En la pantalla que puede quedar a medias: mientras "activo" sea true, no se sale desde la franja
export function useBloquearNavegacion(activo: boolean) {
  useEffect(() => {
    if (!activo) return
    const clave = Symbol()
    bloqueos.add(clave)
    avisar()
    return () => {
      bloqueos.delete(clave)
      avisar()
    }
  }, [activo])
}

// En la franja: true si alguna pantalla pidió no salir
export function useNavegacionBloqueada() {
  return useSyncExternalStore(
    (f) => {
      avisos.add(f)
      return () => avisos.delete(f)
    },
    () => bloqueos.size > 0,
  )
}
