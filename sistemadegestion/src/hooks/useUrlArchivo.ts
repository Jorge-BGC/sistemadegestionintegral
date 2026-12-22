import { useEffect, useState } from 'react'
import { urlArchivo } from '../services/archivos'

// El enlace de un archivo guardado (firmado; ver services/archivos.ts). null mientras se pide o si no hay ruta.
export function useUrlArchivo(bucket: string, ruta: string | null | undefined) {
  const [url, setUrl] = useState<{ de: string; url: string } | null>(null)
  const clave = ruta ? `${bucket}/${ruta}` : null
  useEffect(() => {
    if (!ruta) return
    let vigente = true
    urlArchivo(bucket, ruta).then((u) => vigente && setUrl({ de: `${bucket}/${ruta}`, url: u }))
    return () => {
      vigente = false
    }
  }, [bucket, ruta])
  return clave && url?.de === clave ? url.url : null
}
