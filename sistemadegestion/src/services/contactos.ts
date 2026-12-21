import type { ClaveContacto } from '../config/sitio'
import { supabase } from './supabase'

// Correos del pie de contacto (contactos_sitio). Editores: borrador; modo lectura: lo publicado.
export async function leerContactos(publicados: boolean) {
  const tabla = publicados ? 'contactos_sitio_publicados' : 'contactos_sitio'
  const { data, error } = await supabase.from(tabla).select('clave, correo')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return new Map((data ?? []).map((c) => [c.clave as ClaveContacto, c.correo as string]))
}

// Mismo criterio que la base (contactos_sitio.correo)
export const correoValido = (correo: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) && correo.length <= 254

export async function guardarContacto(clave: ClaveContacto, correo: string) {
  const { error } = await supabase.from('contactos_sitio').upsert({ clave, correo }, { onConflict: 'clave' })
  if (error) throw new Error(`No se pudo guardar el correo: ${error.message}`)
}
