import { supabase } from './supabase'

// Resaltado de las filas con cambios (migración 20261221010000): por tabla del borrador ('riesgos', 'tp_7'…),
// si se usa, el color y cuánto dura. Sin fila en la base = valores por omisión (amarillo, un año).

export type UnidadResaltado = 'dias' | 'meses' | 'anios'

export type Resaltado = {
  activo: boolean
  color: string
  cantidad: number
  unidad: UnidadResaltado
}

export const RESALTADO_OMISION: Resaltado = { activo: true, color: '#fff4ce', cantidad: 1, unidad: 'anios' }

// Mismo límite que la base (resaltado_cambios.cantidad)
export const CANTIDAD_MAXIMA = 120

// Colores sugeridos: claros, para que el texto de la fila se siga leyendo
export const PALETA_RESALTADO: { color: string; nombre: string }[] = [
  { color: '#fff4ce', nombre: 'Amarillo' },
  { color: '#fde7e9', nombre: 'Rosa' },
  { color: '#fed9cc', nombre: 'Durazno' },
  { color: '#dff6dd', nombre: 'Verde' },
  { color: '#deecf9', nombre: 'Azul' },
  { color: '#f3f2f1', nombre: 'Gris' },
]

const UNIDADES: Record<UnidadResaltado, [uno: string, varios: string]> = {
  dias: ['día', 'días'],
  meses: ['mes', 'meses'],
  anios: ['año', 'años'],
}

export const nombreUnidad = (u: UnidadResaltado, n: number) => UNIDADES[u][n === 1 ? 0 : 1]

// "1 año", "6 meses", "15 días"
export const textoDuracion = (r: Resaltado) => `${r.cantidad} ${nombreUnidad(r.unidad, r.cantidad)}`

// "amarillo durante 1 año" / "sin resaltado"
export function textoResaltado(r: Resaltado) {
  if (!r.activo) return 'sin resaltado'
  const nombre = PALETA_RESALTADO.find((p) => p.color === r.color.toLowerCase())?.nombre.toLowerCase()
  return `${nombre ?? `color ${r.color}`} durante ${textoDuracion(r)}`
}

export const mismoResaltado = (a: Resaltado, b: Resaltado) =>
  a.activo === b.activo && a.color.toLowerCase() === b.color.toLowerCase() && a.cantidad === b.cantidad && a.unidad === b.unidad

export const colorValido = (c: string) => /^#[0-9a-fA-F]{6}$/.test(c)

// Hasta cuándo dura el resaltado de una fila cambiada en esa fecha
export function resaltadoHasta(cambio: Date, r: Resaltado) {
  const hasta = new Date(cambio)
  if (r.unidad === 'dias') hasta.setDate(hasta.getDate() + r.cantidad)
  else hasta.setMonth(hasta.getMonth() + r.cantidad * (r.unidad === 'anios' ? 12 : 1))
  return hasta
}

// Si la base aún no tiene la tabla (o no se puede leer), se usan los valores por omisión
export async function leerResaltado(tabla: string): Promise<Resaltado> {
  const { data, error } = await supabase
    .from('resaltado_cambios')
    .select('activo, color, cantidad, unidad')
    .eq('tabla', tabla)
    .maybeSingle()
  if (error || !data) return RESALTADO_OMISION
  return data as Resaltado
}

export async function guardarResaltado(tabla: string, r: Resaltado) {
  const { error } = await supabase
    .from('resaltado_cambios')
    .upsert({ tabla, ...r, color: r.color.toLowerCase() }, { onConflict: 'tabla' })
  if (error) throw new Error(`No se pudo guardar el resaltado de cambios: ${error.message}`)
}
