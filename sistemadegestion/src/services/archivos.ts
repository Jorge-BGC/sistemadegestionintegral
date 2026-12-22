import { supabase } from './supabase'

// Archivos en Storage (documentos, archivos creados, iconos y la foto de la portada). Desde la migración
// 20261222040000 los buckets son privados: cada archivo se abre con un enlace firmado que dura unas horas, y la
// base solo lo da a los editores (cualquier archivo) o, a los demás, si el archivo es el publicado y no está oculto.
// Sin esa migración (buckets públicos) el enlace firmado no se puede pedir y se usa la URL pública de siempre.

// Cuánto dura un enlace (segundos) y cuánto antes de que venza se pide otro
const DURACION = 12 * 60 * 60
const MARGEN = 10 * 60

const enlaces = new Map<string, { url: Promise<string>; hasta: number }>()

export function urlArchivo(bucket: string, ruta: string): Promise<string> {
  const clave = `${bucket}/${ruta}`
  const guardado = enlaces.get(clave)
  if (guardado && guardado.hasta > Date.now()) return guardado.url
  const url = supabase.storage
    .from(bucket)
    .createSignedUrl(ruta, DURACION)
    .then(({ data, error }) =>
      error || !data ? supabase.storage.from(bucket).getPublicUrl(ruta).data.publicUrl : data.signedUrl,
    )
  enlaces.set(clave, { url, hasta: Date.now() + (DURACION - MARGEN) * 1000 })
  return url
}

// Borra los archivos que ya no usa ni el borrador ni lo publicado (reemplazados, quitados, iconos cambiados),
// subidos hace más de una hora. Lo decide la base (archivos_sin_uso, solo editores); se borran con la API de
// Storage. Devuelve cuántos se borraron (0 si la base todavía no tiene la función).
export async function limpiarArchivosSinUso(): Promise<number> {
  const { data, error } = await supabase.rpc('archivos_sin_uso')
  if (error) {
    if (error.code === 'PGRST202') return 0
    throw new Error(error.message)
  }
  const porBucket = new Map<string, string[]>()
  for (const f of (data ?? []) as { bucket: string; ruta: string }[])
    porBucket.set(f.bucket, [...(porBucket.get(f.bucket) ?? []), f.ruta])
  let borrados = 0
  for (const [bucket, rutas] of porBucket) {
    const r = await supabase.storage.from(bucket).remove(rutas)
    if (r.error) throw new Error(r.error.message)
    borrados += r.data?.length ?? 0
  }
  return borrados
}
