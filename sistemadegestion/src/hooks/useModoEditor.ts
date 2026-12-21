import { useEffect, useSyncExternalStore } from 'react'

// Si el "Modo editor" está abierto en la pantalla (lo abre Bienvenida). Lo usa el pie para mostrar el lápiz de
// los botones de contacto, que están fuera del menú
let abierto = 0
const avisos = new Set<() => void>()
const avisar = () => avisos.forEach((f) => f())

export function useMarcarModoEditor(activo: boolean) {
  useEffect(() => {
    if (!activo) return
    abierto++
    avisar()
    return () => {
      abierto--
      avisar()
    }
  }, [activo])
}

export function useModoEditorAbierto() {
  return useSyncExternalStore(
    (f) => {
      avisos.add(f)
      return () => avisos.delete(f)
    },
    () => abierto > 0,
  )
}
