import type { OpcionSelect } from '../components/CampoSelect/CampoSelect'
import { nivelDe } from './calculos'
import type { NivelCalculado } from './calculos'
import type { Categoria } from '../types/graficas'
import type { ColumnaPersonalizada } from '../types/tablas'

// Cálculos de la Información Visual de una tabla creada (fase 5). Sin React: registros (con sus calculadas ya
// calculadas) → números para las gráficas. Qué gráfica sale de cada columna lo decide su tipo.

export type Fila = Record<string, unknown>

const campo = (c: ColumnaPersonalizada) => `c${c.id}`
export const SIN_VALOR = 'Sin valor'

// Lo que da cada columna para graficar
export function salidaDe(c: ColumnaPersonalizada): 'numero' | 'fecha' | 'categoria' | 'nivel' | 'relacion' | 'texto' {
  switch (c.tipo) {
    case 'numero':
      return 'numero'
    case 'fecha':
      return 'fecha'
    case 'opciones':
    case 'si_no':
      return 'categoria'
    case 'relacion':
      return 'relacion'
    case 'calculada':
      switch (c.calculo?.tipo) {
        case 'operacion':
        case 'dias_entre':
        case 'conteo':
          return 'numero'
        case 'fecha_mas':
          return 'fecha'
        case 'condicion':
          return 'categoria'
        case 'matriz':
          return 'nivel'
      }
      return 'texto'
    default:
      return 'texto'
  }
}

const numero = (v: unknown) => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'object' ? (v as NivelCalculado).valor : Number(v)
  return Number.isFinite(n) ? n : null
}

const redondear = (n: number) => Math.round(n * 100) / 100

// Suma, promedio, mínimo y máximo de una columna de número (los registros sin valor no cuentan)
export function estadisticas(filas: Fila[], c: ColumnaPersonalizada) {
  const valores = filas.map((f) => numero(f[campo(c)])).filter((v): v is number => v !== null)
  if (!valores.length) return null
  const suma = valores.reduce((a, b) => a + b, 0)
  return {
    n: valores.length,
    suma: redondear(suma),
    promedio: redondear(suma / valores.length),
    minimo: Math.min(...valores),
    maximo: Math.max(...valores),
  }
}

const texto = (v: unknown) =>
  v === true ? 'Sí' : v === false ? 'No' : v === null || v === undefined || v === '' ? SIN_VALOR : String(v)

// Cuántos registros hay de cada valor: las opciones en su orden (también las que no tienen registros) y luego
// los demás valores; "Sin valor" al final, solo si hay
export function conteoPorValor(filas: Fila[], c: ColumnaPersonalizada) {
  const orden = c.tipo === 'opciones' ? c.opciones : c.tipo === 'si_no' ? ['Sí', 'No'] : []
  const cuenta = new Map<string, number>(orden.map((o) => [o, 0]))
  for (const f of filas) {
    const v = texto(f[campo(c)])
    cuenta.set(v, (cuenta.get(v) ?? 0) + 1)
  }
  const sinValor = cuenta.get(SIN_VALOR) ?? 0
  cuenta.delete(SIN_VALOR)
  const elementos = [...cuenta].map(([etiqueta, valor]) => ({ etiqueta, valor }))
  // Valores libres (condiciones): de más a menos
  if (!orden.length) elementos.sort((a, b) => b.valor - a.valor)
  return sinValor ? [...elementos, { etiqueta: SIN_VALOR, valor: sinValor }] : elementos
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

// Registros por mes (los 12 meses más recientes que tienen registros, en orden)
export function porMes(filas: Fila[], c: ColumnaPersonalizada) {
  const cuenta = new Map<string, number>()
  for (const f of filas) {
    const v = f[campo(c)]
    if (typeof v !== 'string' || !/^\d{4}-\d{2}/.test(v)) continue
    const mes = v.slice(0, 7)
    cuenta.set(mes, (cuenta.get(mes) ?? 0) + 1)
  }
  return [...cuenta]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([mes, valor]) => ({ etiqueta: `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`, valor }))
}

// Con qué registros se relacionan más (los 8 primeros)
export function masRelacionados(filas: Fila[], c: ColumnaPersonalizada, opciones: OpcionSelect[]) {
  const cuenta = new Map<string, number>()
  for (const f of filas) {
    const v = f[campo(c)]
    if (v === null || v === undefined) continue
    cuenta.set(String(v), (cuenta.get(String(v)) ?? 0) + 1)
  }
  return [...cuenta]
    .map(([id, valor]) => ({ etiqueta: opciones.find((o) => o.valor === id)?.etiqueta ?? `N. ${id}`, valor }))
    .sort((a, b) => b.valor - a.valor || a.etiqueta.localeCompare(b.etiqueta))
    .slice(0, 8)
}

// Matriz de cruce: sus niveles (en orden, con color) y cuántos registros caen en cada uno y en cada celda
export function resumenCruce(filas: Fila[], c: ColumnaPersonalizada, columnas: ColumnaPersonalizada[]) {
  if (c.calculo?.tipo !== 'matriz') return null
  const calculo = c.calculo
  const y = columnas.find((x) => campo(x) === calculo.eje_y)
  const x = columnas.find((k) => campo(k) === calculo.eje_x)
  if (!y || !x) return null
  const niveles = calculo.niveles.map((n) => ({
    clave: n.nombre,
    etiqueta: n.nombre,
    color: n.color,
    destacado: false,
  }))
  const conteo: Record<string, number> = Object.fromEntries(niveles.map((n) => [n.clave, 0]))
  const celdas = new Map<string, number>()
  let evaluados = 0
  for (const f of filas) {
    const i = y.opciones.indexOf(String(f[calculo.eje_y] ?? ''))
    const j = x.opciones.indexOf(String(f[calculo.eje_x] ?? ''))
    if (i < 0 || j < 0) continue
    evaluados++
    const k = `${i + 1}-${j + 1}`
    celdas.set(k, (celdas.get(k) ?? 0) + 1)
    const nivel = nivelDe(calculo.niveles, calculo.celdas[k])
    if (nivel) conteo[nivel.nombre]++
  }
  const escala = (col: ColumnaPersonalizada) =>
    col.opciones.map((o, i) => ({ numero: i + 1, valor: `${i + 1}: ${o}`, descripcion: col.descripciones[o] ?? o }))
  return {
    niveles: niveles as (Categoria & { color: string; destacado: boolean })[],
    conteo,
    evaluados,
    ejeY: { titulo: y.nombre, escala: escala(y) },
    ejeX: { titulo: x.nombre, escala: escala(x) },
    nivelEn: (fi: number, co: number) => {
      const valor = calculo.celdas[`${fi}-${co}`]
      const n = valor === undefined ? null : nivelDe(calculo.niveles, valor)
      return n ? { valor, descripcion: n.nombre, color: n.color } : null
    },
    enCelda: (fi: number, co: number) => celdas.get(`${fi}-${co}`) ?? 0,
  }
}
