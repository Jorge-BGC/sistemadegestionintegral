import { supabase } from './supabase'

// "Modo editor" de los menús: orden de los botones (disposicion_menus) y nombre/color de cada botón y
// texto del título (personalizacion_menus). Editores: borrador; modo lectura: lo publicado.
// Solo se guarda lo que difiere del original: volver al original borra la fila. Así el borrador solo
// difiere de lo publicado cuando de verdad cambió algo (y "Publicar cambios" no se activa en vano).

// Elemento de personalización que corresponde al título del menú
export const TITULO = '#titulo'
// Foto de la portada (menú "inicio"): se guarda como el icono de este elemento (columna icono, bucket iconos-menus)
export const FOTO = '#foto'

export type Personalizacion = {
  texto: string | null // null = el original
  color: string | null // '#rrggbb'; null = el verde corporativo
  icono: string | null // ruta en el bucket iconos-menus; null = sin icono
}

const BUCKET_ICONOS = 'iconos-menus'
export const TIPOS_ICONO = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
export const TAMANO_ICONO = 1024 * 1024 // 1 MB, igual que el bucket

export const urlIcono = (ruta: string) => supabase.storage.from(BUCKET_ICONOS).getPublicUrl(ruta).data.publicUrl

// Por qué no se acepta un icono; null si está bien
export function problemaIcono(archivo: File) {
  if (!TIPOS_ICONO.includes(archivo.type)) return 'El icono debe ser una imagen (PNG, JPG, WEBP, GIF o SVG).'
  if (archivo.size > TAMANO_ICONO) return 'El icono pesa más de 1 MB.'
  return null
}

export type DatosMenus = {
  ordenes: Map<string, string[]>
  // menú → elemento (nombre original del botón o TITULO) → personalización
  personalizacion: Map<string, Map<string, Personalizacion>>
  // menú → botones originales ocultos (nombre original)
  ocultos: Map<string, Set<string>>
}

// Orden de los menús. Lo publicado se lee con disposicion_publicada() (20261218000000), que no incluye los menús ni
// los botones ocultos; si esa función aún no existe (migración sin aplicar), se lee la tabla como antes
async function leerOrdenes(publicados: boolean) {
  if (!publicados) return supabase.from('disposicion_menus').select('menu, orden')
  const r = await supabase.rpc('disposicion_publicada')
  return r.error ? supabase.from('disposicion_menus_publicados').select('menu, orden') : r
}

export async function leerMenus(publicados: boolean): Promise<DatosMenus> {
  const sufijo = publicados ? '_publicados' : ''
  const [ordenes, personal, ocultas] = await Promise.all([
    leerOrdenes(publicados),
    supabase.from(`personalizacion_menus${sufijo}`).select('menu, elemento, texto, color, icono'),
    supabase.from(`botones_ocultos${sufijo}`).select('menu, elemento'),
  ])
  if (ordenes.error) throw new Error(`Tabla "disposicion_menus${sufijo}": ${ordenes.error.message}`)
  const personalizacion = new Map<string, Map<string, Personalizacion>>()
  // Si personalizacion_menus aún no existe, el orden sigue funcionando
  for (const p of personal.data ?? []) {
    const delMenu = personalizacion.get(p.menu) ?? new Map<string, Personalizacion>()
    delMenu.set(p.elemento, { texto: p.texto, color: p.color, icono: p.icono ?? null })
    personalizacion.set(p.menu, delMenu)
  }
  // Si botones_ocultos aún no existe, no hay ocultos
  const ocultos = new Map<string, Set<string>>()
  for (const o of ocultas.data ?? []) ocultos.set(o.menu, new Set([...(ocultos.get(o.menu) ?? []), o.elemento]))
  return {
    ordenes: new Map((ordenes.data as { menu: string; orden: string[] }[]).map((d) => [d.menu, d.orden])),
    personalizacion,
    ocultos,
  }
}

// Ocultar o restaurar un botón de un menú, original o creado desde el sitio (por su nombre original; no borra nada)
export async function ocultarBoton(menu: string, elemento: string, ocultar: boolean) {
  const { error } = ocultar
    ? // Si ya estaba oculto no pasa nada (solo requiere permiso de insertar)
      await supabase
        .from('botones_ocultos')
        .upsert({ menu, elemento }, { onConflict: 'menu,elemento', ignoreDuplicates: true })
    : await supabase.from('botones_ocultos').delete().match({ menu, elemento })
  if (error) throw new Error(error.message)
}

// orden null = el original (se borra la fila)
export async function guardarOrden(menu: string, orden: string[] | null) {
  const { error } = orden
    ? await supabase.from('disposicion_menus').upsert({ menu, orden }, { onConflict: 'menu' })
    : await supabase.from('disposicion_menus').delete().eq('menu', menu)
  if (error) throw new Error(error.message)
}

// Sin texto, color ni icono = el original (se borra la fila). Con "archivo", primero se sube el icono nuevo.
// "anterior": el icono que tenía; si ya no lo usa nadie (ni lo publicado), se borra del bucket.
// Devuelve lo que quedó guardado (con la ruta del icono nuevo, si se subió).
export async function guardarPersonalizacion(
  menu: string,
  elemento: string,
  p: Personalizacion,
  archivo: File | null,
  anterior: string | null,
): Promise<Personalizacion> {
  let guardado = p
  if (archivo) {
    const problema = problemaIcono(archivo)
    if (problema) throw new Error(problema)
    const extension = archivo.name.includes('.') ? archivo.name.split('.').pop()!.toLowerCase() : 'png'
    const ruta = `${crypto.randomUUID()}.${extension}`
    const subida = await supabase.storage
      .from(BUCKET_ICONOS)
      .upload(ruta, archivo, { contentType: archivo.type, upsert: false })
    if (subida.error) throw new Error(subida.error.message)
    guardado = { ...p, icono: ruta }
  }

  const { error } =
    guardado.texto === null && guardado.color === null && guardado.icono === null
      ? await supabase.from('personalizacion_menus').delete().match({ menu, elemento })
      : await supabase
          .from('personalizacion_menus')
          .upsert({ menu, elemento, ...guardado }, { onConflict: 'menu,elemento' })
  if (error) {
    if (archivo && guardado.icono) await supabase.storage.from(BUCKET_ICONOS).remove([guardado.icono])
    throw new Error(error.message)
  }

  if (anterior && anterior !== guardado.icono) {
    const enUso = await supabase.from('personalizacion_menus_publicados').select('menu').eq('icono', anterior).limit(1)
    if (!enUso.error && enUso.data.length === 0) await supabase.storage.from(BUCKET_ICONOS).remove([anterior])
  }
  return guardado
}

// Aplica un orden guardado: primero los que están en la lista (en ese orden), después los demás
// (p. ej. un botón nuevo) en su orden original
export function ordenarPor<T extends { titulo: string }>(opciones: T[], orden: string[] | undefined): T[] {
  if (!orden?.length) return opciones
  const posicion = (t: string) => {
    const i = orden.indexOf(t)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  return opciones
    .map((o, i) => ({ o, i }))
    .sort((a, b) => posicion(a.o.titulo) - posicion(b.o.titulo) || a.i - b.i)
    .map(({ o }) => o)
}
