import { supabase } from './supabase'

// Bitácora de publicaciones (migración 20261221020000): cada "Publicar Cambios" con quién, cuándo y qué se publicó.
// La escribe la base al publicar; solo los editores la leen.

// Lo publicado de una tabla: por número (tablas con registros) o cuántas filas cambiaron (documentos, menús…);
// o un botón o tabla que se publicó por primera vez
export type CambioPublicado =
  | { tabla: string; altas: number[]; cambios: number[]; borrados: number[] }
  | { tabla: string; filas: number }
  | { nuevo: 'menu' | 'tabla' | 'archivo'; nombre: string }

export type Publicacion = {
  id: number
  fecha: string
  usuario: string | null
  cambios: CambioPublicado[]
}

export const LIMITE_PUBLICACIONES = 30

// Sin la migración todavía, la tabla no existe: se avisa en lugar de fallar
export class SinBitacora extends Error {}

export async function leerPublicaciones(desde = 0): Promise<Publicacion[]> {
  const { data, error } = await supabase
    .from('publicaciones')
    .select('id, fecha, usuario, cambios')
    .order('fecha', { ascending: false })
    .range(desde, desde + LIMITE_PUBLICACIONES - 1)
  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') throw new SinBitacora(error.message)
    throw new Error(`Bitácora de publicaciones: ${error.message}`)
  }
  return data as Publicacion[]
}
