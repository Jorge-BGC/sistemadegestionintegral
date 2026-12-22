import { useCallback, useEffect, useState } from 'react'
import { hayCambiosSinPublicar, publicarCambios } from '../services/publicacion'
import { limpiarArchivosSinUso } from '../services/archivos'

// Estado del botón "Publicar cambios" de un editor con sesión iniciada
export function usePublicacion(editor: string | null) {
  const [pendiente, setPendiente] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // La pregunta "¿Publicar?" está abierta
  const [confirmando, setConfirmando] = useState(false)

  // Se llama al iniciar sesión y después de cada guardado o borrado
  const revisar = useCallback(() => {
    if (!editor) return
    hayCambiosSinPublicar()
      .then((p) => {
        setPendiente(p)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [editor])

  useEffect(revisar, [revisar])

  // El botón solo abre la confirmación; publicar() corre al aceptarla
  const pedirPublicar = () => setConfirmando(true)
  const cancelarPublicar = () => setConfirmando(false)

  async function publicar() {
    setConfirmando(false)
    setPublicando(true)
    setError(null)
    try {
      await publicarCambios()
      setPendiente(false)
      // Ya publicados, los archivos que nadie usa (reemplazados o quitados) se borran del Storage. Si falla, no
      // afecta la publicación: se intenta de nuevo la próxima vez
      limpiarArchivosSinUso().catch((e: Error) => console.warn('Limpieza de archivos:', e.message))
    } catch (e) {
      setError(`No se pudo publicar: ${(e as Error).message}`)
    } finally {
      setPublicando(false)
    }
  }

  return { pendiente, publicando, error, confirmando, revisar, pedirPublicar, cancelarPublicar, publicar }
}
