import { supabase } from './supabase'
import { urlArchivo } from './archivos'

// Documentos de un solo archivo (Política Integral; Misión, Visión y Valores; certificados): una imagen
// o PDF en Storage + una fila que dice cuál es el vigente. Los editores trabajan sobre <tabla>
// (borrador); el modo lectura lee <tabla>_publicados, que cambia con "Publicar cambios".

export type Documento = {
  titulo: string // "Política Integral"
  tabla: string // politica_integral
  bucket: string // politica-integral
  // Qué fila es la del documento: { id: 1 } si la tabla tiene uno solo (por defecto);
  // { clave: 'iso14001_es' } en tablas con varios (certificados)
  fila?: { id: 1 } | { clave: string }
}

const filaDe = (doc: Documento) => doc.fila ?? { id: 1 }

export const TIPOS_PERMITIDOS = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif']
export const TAMANO_MAXIMO = 20 * 1024 * 1024 // 20 MB, igual que los buckets

export type ArchivoDocumento = {
  ruta: string
  nombre: string
  tipo: string
  subido_por: string
  subido: string
  url: string
}


async function leer(tabla: string, fila: Record<string, string | number>) {
  const { data, error } = await supabase.from(tabla).select('ruta, nombre, tipo, subido_por, subido').match(fila).maybeSingle()
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
}

// El archivo vigente (borrador para el editor, publicado para el modo lectura); null si no hay
export async function leerDocumento(doc: Documento, publicados: boolean): Promise<ArchivoDocumento | null> {
  const fila = await leer(publicados ? `${doc.tabla}_publicados` : doc.tabla, filaDe(doc))
  // Enlace firmado (los buckets son privados desde 20261222040000)
  return fila ? { ...fila, url: await urlArchivo(doc.bucket, fila.ruta) } : null
}

// Por qué no se acepta un archivo; null si está bien
export function problemaArchivo(archivo: File) {
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) return 'Solo se permiten imágenes (PNG, JPG, WEBP, GIF) o PDF.'
  if (archivo.size > TAMANO_MAXIMO) return 'El archivo pesa más de 20 MB.'
  return null
}

// Borra del Storage el archivo del borrador si ya no lo usa nadie (ni el borrador ni lo publicado)
async function limpiar(doc: Documento, ruta: string | undefined) {
  if (!ruta) return
  const publicado = await leer(`${doc.tabla}_publicados`, filaDe(doc))
  if (publicado?.ruta === ruta) return
  await supabase.storage.from(doc.bucket).remove([ruta])
}

// Sube el archivo y lo deja como el del borrador (se ve en modo lectura al publicar)
export async function subirDocumento(doc: Documento, archivo: File) {
  const problema = problemaArchivo(archivo)
  if (problema) throw new Error(problema)
  const anterior = await leer(doc.tabla, filaDe(doc))
  const extension = archivo.name.includes('.') ? archivo.name.split('.').pop()!.toLowerCase() : 'bin'
  const ruta = `${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID()}.${extension}`

  const subida = await supabase.storage.from(doc.bucket).upload(ruta, archivo, { contentType: archivo.type, upsert: false })
  if (subida.error) throw new Error(subida.error.message)

  // Quién y cuándo los pone la base de datos
  const fila = filaDe(doc)
  const { error } = await supabase
    .from(doc.tabla)
    .upsert({ ...fila, ruta, nombre: archivo.name, tipo: archivo.type }, { onConflict: Object.keys(fila).join(',') })
  if (error) {
    await supabase.storage.from(doc.bucket).remove([ruta])
    throw new Error(error.message)
  }
  await limpiar(doc, anterior?.ruta)
}

// Quita el archivo del borrador (al publicar, el modo lectura se queda sin él)
export async function quitarDocumento(doc: Documento) {
  const anterior = await leer(doc.tabla, filaDe(doc))
  const { error } = await supabase.from(doc.tabla).delete().match(filaDe(doc))
  if (error) throw new Error(error.message)
  await limpiar(doc, anterior?.ruta)
}
