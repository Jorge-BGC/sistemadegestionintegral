import { formatoFecha } from './fecha'
import type { TipoColumna } from '../types/tablas'

// Cambiar el tipo de una columna guardada (migración 20261222030000): las mismas reglas que
// public.columna_convertir en la base, para la vista previa de "Editar estructura". La base vuelve a revisar todo
// al guardar.

// Tipos entre los que se puede cambiar (Relación con… y Calculada no)
export const TIPOS_CONVERTIBLES: TipoColumna[] = ['texto', 'numero', 'fecha', 'opciones', 'si_no']
export const convertible = (de: TipoColumna, a: TipoColumna) =>
  TIPOS_CONVERTIBLES.includes(de) && TIPOS_CONVERTIBLES.includes(a)

const NOMBRE_TIPO: Record<string, string> = {
  texto: 'texto',
  numero: 'número',
  fecha: 'fecha',
  opciones: 'una de las opciones',
  si_no: 'Sí / No',
}

// ok: el valor como se guardará (null = vacío) y cómo se verá; si no: por qué no
export type Conversion = { ok: true; valor: string | number | boolean | null; ver: string } | { ok: false; motivo: string }

// Un valor guardado, como se ve en el sitio (el punto de partida de la conversión)
export function textoGuardado(v: unknown, de: TipoColumna): string | null {
  if (v === null || v === undefined) return null
  if (de === 'si_no') return v === true || v === 'true' ? 'Sí' : 'No'
  if (de === 'fecha' && typeof v === 'string') return formatoFecha(v.slice(0, 10))
  if (de === 'numero') return String(Number(v))
  const t = String(v).trim()
  return t === '' ? null : t
}

function fechaIso(t: string) {
  let m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  let a: number, mes: number, d: number
  if (m) [d, mes, a] = [Number(m[1]), Number(m[2]), Number(m[3])]
  else {
    m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!m) return null
    ;[a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  }
  const f = new Date(Date.UTC(a, mes - 1, d))
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== mes - 1 || f.getUTCDate() !== d) return null
  return `${String(a).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const sinAcentos = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export function convertirValor(v: unknown, de: TipoColumna, a: TipoColumna, opciones: string[]): Conversion {
  const t = textoGuardado(v, de)
  if (t === null) return { ok: true, valor: null, ver: '' }
  const no = (): Conversion => ({ ok: false, motivo: `no es ${NOMBRE_TIPO[a]}` })
  switch (a) {
    case 'texto':
      return { ok: true, valor: t, ver: t }
    case 'numero': {
      if (!['texto', 'opciones', 'numero'].includes(de)) return no()
      let limpio: string | null = null
      if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) limpio = t.replace(/,/g, '')
      else if (/^-?\d+([.,]\d+)?$/.test(t)) limpio = t.replace(',', '.')
      if (limpio === null) return no()
      const n = Number(limpio)
      return { ok: true, valor: n, ver: n.toLocaleString('es-MX', { maximumFractionDigits: 6 }) }
    }
    case 'fecha': {
      if (!['texto', 'opciones', 'fecha'].includes(de)) return no()
      const f = fechaIso(t)
      return f ? { ok: true, valor: f, ver: formatoFecha(f) } : no()
    }
    case 'si_no': {
      if (!['texto', 'opciones', 'numero', 'si_no'].includes(de)) return no()
      const n = sinAcentos(t)
      if (['si', 's', 'x', 'true', 'verdadero', '1'].includes(n)) return { ok: true, valor: true, ver: 'Sí' }
      if (['no', 'n', 'false', 'falso', '0'].includes(n)) return { ok: true, valor: false, ver: 'No' }
      return no()
    }
    case 'opciones': {
      const o = opciones.find((x) => x.trim().toLowerCase() === t.toLowerCase())
      return o !== undefined ? { ok: true, valor: o, ver: o } : no()
    }
    default:
      return no()
  }
}

// Los valores distintos de una columna (con cuántos registros tienen cada uno) y cómo quedará cada uno
export type ValorConvertido = { actual: string; cuantos: number; conversion: Conversion }

export function vistaPrevia(valores: unknown[], de: TipoColumna, a: TipoColumna, opciones: string[]) {
  const grupos = new Map<string, { v: unknown; cuantos: number }>()
  let vacios = 0
  for (const v of valores) {
    const t = textoGuardado(v, de)
    if (t === null) {
      vacios++
      continue
    }
    const g = grupos.get(t)
    if (g) g.cuantos++
    else grupos.set(t, { v, cuantos: 1 })
  }
  const lista: ValorConvertido[] = [...grupos.entries()].map(([actual, g]) => ({
    actual,
    cuantos: g.cuantos,
    conversion: convertirValor(g.v, de, a, opciones),
  }))
  const fallan = lista.filter((x) => !x.conversion.ok)
  return { lista, vacios, fallan, registrosConError: fallan.reduce((s, x) => s + x.cuantos, 0) }
}
