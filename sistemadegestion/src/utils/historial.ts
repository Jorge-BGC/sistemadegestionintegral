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

// ── Comentarios (botón "i", migración 20261222020000): se guardan todos juntos en "comentarios"; en el historial
// se muestra cada uno por separado ("Comentario de Causa"), con la clave "comentario:<columna>"
export const PREFIJO_COMENTARIO = 'comentario:'
const COMENTARIOS = 'comentarios'
const objeto = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}

// Los campos de un cambio, legibles: [campo, antes, después] (los comentarios, uno por uno)
export function cambiosVisibles(datos: Record<string, unknown>): [string, unknown, unknown][] {
  return Object.entries(datos)
    .filter(([k]) => !OCULTOS.has(k))
    .flatMap(([k, par]): [string, unknown, unknown][] => {
      const [antes, despues] = Array.isArray(par) ? par : [null, par]
      if (k !== COMENTARIOS) return [[k, antes, despues]]
      const a = objeto(antes)
      const d = objeto(despues)
      return [...new Set([...Object.keys(a), ...Object.keys(d)])]
        .filter((c) => (a[c] ?? null) !== (d[c] ?? null))
        .map((c) => [PREFIJO_COMENTARIO + c, a[c] ?? null, d[c] ?? null])
    })
}

// Los campos de un registro completo (alta, borrado, restaurado), sin los vacíos
export function datosVisibles(datos: Record<string, unknown>): [string, unknown][] {
  return Object.entries(datos)
    .flatMap(([k, v]): [string, unknown][] =>
      k === COMENTARIOS ? Object.entries(objeto(v)).map(([c, t]) => [PREFIJO_COMENTARIO + c, t]) : [[k, v]],
    )
    .filter(([k, v]) => !OCULTOS.has(k) && v !== null && v !== '')
}

// Nombre visible de un campo del historial. Comentarios: por el nombre de su columna ("c12" → su nombre; las
// columnas originales de las matrices ya vienen por su encabezado)
export function etiquetaHistorial(k: string, etiquetas: Record<string, string>) {
  if (k === COMENTARIOS) return 'Comentarios'
  if (!k.startsWith(PREFIJO_COMENTARIO)) return etiquetas[k] ?? k
  const columna = k.slice(PREFIJO_COMENTARIO.length)
  return `Comentario de ${etiquetas[columna] ?? columna}`
}
