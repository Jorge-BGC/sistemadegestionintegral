import type { Calculo, ColumnaPersonalizada, NivelCruce, Operando } from '../types/tablas'

// Valores de las columnas calculadas (fase 4). No se guardan: se calculan al mostrar cada registro, en el orden
// de las columnas (una calculada solo usa columnas anteriores). Referencias: el campo de la columna ("c12").

export type NivelCalculado = { valor: number; nombre: string; color: string }
export type ValorCalculado = number | string | NivelCalculado | null

// Conteos de registros relacionados: por campo de la calculada → por id del registro → cuántos
export type Conteos = Record<string, Map<number, number>>

const campo = (c: ColumnaPersonalizada) => `c${c.id}`

// 'aaaa-mm-dd' local de hoy
export function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const fecha = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null)
const dia = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}

function sumarFecha(iso: string, cantidad: number, unidad: 'dias' | 'meses' | 'anios') {
  const [a, m, d] = iso.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1, d))
  if (unidad === 'dias') f.setUTCDate(f.getUTCDate() + cantidad)
  else {
    const meses = unidad === 'meses' ? cantidad : cantidad * 12
    // Fin de mes: 31 de enero + 1 mes = 28 (o 29) de febrero
    const destino = new Date(Date.UTC(a, m - 1 + meses, 1))
    const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate()
    destino.setUTCDate(Math.min(d, ultimo))
    return destino.toISOString().slice(0, 10)
  }
  return f.toISOString().slice(0, 10)
}

const numero = (v: unknown) => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return (v as NivelCalculado).valor ?? null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// Nivel en que cae un valor de la matriz de cruce (niveles contiguos desde 1)
export function nivelDe(niveles: NivelCruce[], valor: number) {
  let desde = 1
  for (const n of niveles) {
    if (valor >= desde && valor <= n.max) return n
    desde = n.max + 1
  }
  return null
}

// Texto para comparar en una condición (sí/no como "Sí"/"No")
const comoTexto = (v: unknown) =>
  v === true ? 'Sí' : v === false ? 'No' : v === null || v === undefined ? '' : String(v)

function calcular(
  calculo: Calculo,
  valores: Record<string, unknown>,
  columnas: ColumnaPersonalizada[],
  conteos: Conteos,
  propio: string,
  id: number | null,
): ValorCalculado {
  const operando = (o: Operando) => ('numero' in o ? o.numero : numero(valores[o.ref]))
  switch (calculo.tipo) {
    case 'operacion': {
      const a = operando(calculo.a)
      const b = operando(calculo.b)
      if (a === null || b === null) return null
      const r =
        calculo.op === '+' ? a + b : calculo.op === '-' ? a - b : calculo.op === '*' ? a * b : b === 0 ? null : a / b
      return r === null ? null : Math.round(r * 1e6) / 1e6
    }
    case 'fecha_mas': {
      const f = fecha(valores[calculo.ref])
      return f ? sumarFecha(f, calculo.cantidad, calculo.unidad) : null
    }
    case 'dias_entre': {
      const desde = calculo.desde === 'hoy' ? hoy() : fecha(valores[calculo.desde])
      const hasta = calculo.hasta === 'hoy' ? hoy() : fecha(valores[calculo.hasta])
      return desde && hasta ? Math.round((dia(hasta) - dia(desde)) / 86_400_000) : null
    }
    case 'condicion': {
      const v = valores[calculo.ref]
      if (v === null || v === undefined || v === '') return null
      const n = numero(v)
      // Un número escrito en el formulario (vista previa) también compara como número con «mayor» o «menor que»
      const esNumero =
        typeof v === 'number' ||
        (typeof v === 'object' && v !== null) ||
        (!['=', '<>'].includes(calculo.comparador) && n !== null)
      let cumple: boolean
      if (esNumero && n !== null) {
        const k = Number(calculo.valor)
        cumple =
          calculo.comparador === '<'
            ? n < k
            : calculo.comparador === '<='
              ? n <= k
              : calculo.comparador === '='
                ? n === k
                : calculo.comparador === '>='
                  ? n >= k
                  : calculo.comparador === '>'
                    ? n > k
                    : n !== k
      } else {
        const igual = comoTexto(v).trim().toLowerCase() === calculo.valor.trim().toLowerCase()
        cumple = calculo.comparador === '<>' ? !igual : igual
      }
      return (cumple ? calculo.si : calculo.si_no) || null
    }
    case 'conteo':
      return id === null ? null : (conteos[propio]?.get(id) ?? 0)
    case 'matriz': {
      const y = columnas.find((c) => campo(c) === calculo.eje_y)
      const x = columnas.find((c) => campo(c) === calculo.eje_x)
      if (!y || !x) return null
      const i = y.opciones.indexOf(String(valores[calculo.eje_y] ?? ''))
      const j = x.opciones.indexOf(String(valores[calculo.eje_x] ?? ''))
      if (i < 0 || j < 0) return null
      const valor = calculo.celdas[`${i + 1}-${j + 1}`]
      if (valor === undefined) return null
      const n = nivelDe(calculo.niveles, valor)
      return n ? { valor, nombre: n.nombre, color: n.color } : null
    }
  }
}

// Todos los valores calculados de un registro (en orden: una calculada puede usar otra anterior)
export function calcularFila(
  columnas: ColumnaPersonalizada[],
  fila: Record<string, unknown>,
  conteos: Conteos,
): Record<string, ValorCalculado> {
  const valores: Record<string, unknown> = { ...fila }
  const resultado: Record<string, ValorCalculado> = {}
  const id = typeof fila.id === 'number' ? fila.id : null
  for (const c of columnas) {
    if (c.tipo !== 'calculada' || !c.calculo || c.archivada) continue
    const v = calcular(c.calculo, valores, columnas, conteos, campo(c), id)
    resultado[campo(c)] = v
    valores[campo(c)] = v
  }
  return resultado
}

// De dónde sale cada referencia: "c12" (guardado) ↔ "g12" (clave en el diseñador). Los conteos apuntan a otra
// tabla y no se tocan.
export function calculoConClaves(calculo: Calculo, aClave: (campo: string) => string): Calculo {
  const r = (x: string) => (x === 'hoy' ? x : aClave(x))
  switch (calculo.tipo) {
    case 'operacion':
      return {
        ...calculo,
        a: 'ref' in calculo.a ? { ref: r(calculo.a.ref) } : calculo.a,
        b: 'ref' in calculo.b ? { ref: r(calculo.b.ref) } : calculo.b,
      }
    case 'fecha_mas':
    case 'condicion':
      return { ...calculo, ref: r(calculo.ref) }
    case 'dias_entre':
      return { ...calculo, desde: r(calculo.desde), hasta: r(calculo.hasta) }
    case 'matriz':
      return { ...calculo, eje_y: r(calculo.eje_y), eje_x: r(calculo.eje_x) }
    default:
      return calculo
  }
}
