import { formatoFecha } from './fecha'

// Cómo se muestran los valores guardados en el historial de cambios (HistorialRegistros y ActividadReciente)

// Campos que no dicen nada a quien lee el historial
export const OCULTOS = new Set(['id', 'creado'])

export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T/

// Un valor guardado, legible: fechas en dd/mm/aaaa, Sí / No, listas separadas por comas. null = vacío (quien lo
// muestra pone "(vacío)")
export function textoHistorial(v: unknown): string | null {
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return null
  if (Array.isArray(v)) return v.map((x) => textoHistorial(x) ?? '—').join(', ')
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'string' && FECHA.test(v)) return formatoFecha(v)
  if (typeof v === 'string' && FECHA_HORA.test(v)) return fechaHora(v)
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}
