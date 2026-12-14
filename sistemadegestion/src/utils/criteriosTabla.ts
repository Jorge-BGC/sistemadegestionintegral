import { numeroEscrito } from './criterios'
import { disenoDe } from './disenoTabla'
import type { NivelEscalaBorrador, NivelResultadoBorrador } from '../types/criterios'
import type { CalculoMatriz, ColumnaPersonalizada, DisenoTabla, TablaPersonalizada } from '../types/tablas'

// "Criterios de evaluación" de una tabla creada: sus matrices de cruce (valores y niveles) y las escalas, que son
// las opciones de las listas que cruzan. Las celdas se guardan por id de opción mientras se edita ("idY|idX"), así
// que insertar, quitar o mover opciones no revuelve los valores. Se guarda como un cambio de estructura.

// Un cruce vale de 1 a TOPE (un peso); el último nivel sigue en adelante
export const TOPE_CRUCE = 999

export type MatrizTabla = {
  columna: ColumnaPersonalizada
  calculo: CalculoMatriz
  ejeY: ColumnaPersonalizada
  ejeX: ColumnaPersonalizada
}

export type BorradorCriteriosTabla = {
  // Opciones de cada eje, por el campo de su columna ("c12")
  escalas: Record<string, NivelEscalaBorrador[]>
  // Por el id de la columna de cada matriz
  matrices: Record<number, { celdas: Record<string, string>; niveles: NivelResultadoBorrador[] }>
}

// Todas las matrices de cruce de la tabla, también las archivadas (sus valores siguen a las opciones de sus ejes)
export function matricesDe(t: TablaPersonalizada): MatrizTabla[] {
  return t.columnas.flatMap((columna) => {
    const calculo = columna.calculo
    if (calculo?.tipo !== 'matriz') return []
    const ejeY = t.columnas.find((c) => `c${c.id}` === calculo.eje_y)
    const ejeX = t.columnas.find((c) => `c${c.id}` === calculo.eje_x)
    return ejeY && ejeX ? [{ columna, calculo, ejeY, ejeX }] : []
  })
}

export const tieneCriterios = (t: TablaPersonalizada) => matricesDe(t).some((m) => !m.columna.archivada)

export function borradorDeTabla(t: TablaPersonalizada): BorradorCriteriosTabla {
  const b: BorradorCriteriosTabla = { escalas: {}, matrices: {} }
  for (const { columna, calculo, ejeY, ejeX } of matricesDe(t)) {
    for (const eje of [ejeY, ejeX]) {
      b.escalas[`c${eje.id}`] = eje.opciones.map((o, i) => ({
        id: `n${i + 1}`,
        origen: i + 1,
        nombre: o,
        descripcion: eje.descripciones[o] ?? '',
        regla: '',
      }))
    }
    b.matrices[columna.id] = {
      celdas: Object.fromEntries(
        Object.entries(calculo.celdas).map(([k, v]) => [k.replace(/^(\d+)-(\d+)$/, 'n$1|n$2'), String(v)]),
      ),
      niveles: calculo.niveles.map((n, i) => ({
        id: `r${i}`,
        nombre: n.nombre,
        texto: n.texto ?? '',
        max: String(n.max),
        color: n.color,
        destacado: false,
      })),
    }
  }
  return b
}

// El borrador, aplicado a la estructura de la tabla (lo que se manda a guardar)
export function disenoConCriterios(t: TablaPersonalizada, b: BorradorCriteriosTabla): DisenoTabla {
  const diseno = disenoDe(t)
  const matrices = matricesDe(t)
  return {
    ...diseno,
    columnas: diseno.columnas.map((c) => {
      const escala = b.escalas[`c${c.id}`]
      if (escala) {
        const guardadas = t.columnas.find((x) => x.id === c.id)!.opciones
        return {
          ...c,
          opciones: escala.map((n) => ({
            id: n.id,
            origen: n.origen === null ? null : guardadas[n.origen - 1],
            nombre: n.nombre,
            descripcion: n.descripcion,
          })),
        }
      }
      const m = matrices.find((x) => x.columna.id === c.id)
      if (!m || c.calculo?.tipo !== 'matriz') return c
      const { celdas, niveles } = b.matrices[m.columna.id]
      const valores: Record<string, number> = {}
      b.escalas[m.calculo.eje_y].forEach((y, i) =>
        b.escalas[m.calculo.eje_x].forEach((x, j) => {
          const v = numeroEscrito(celdas[`${y.id}|${x.id}`] ?? '')
          if (v !== null) valores[`${i + 1}-${j + 1}`] = v
        }),
      )
      return {
        ...c,
        calculo: {
          ...c.calculo,
          celdas: valores,
          niveles: niveles.map((n, i) => ({
            nombre: n.nombre.trim(),
            max: i === niveles.length - 1 ? TOPE_CRUCE : (numeroEscrito(n.max) ?? 0),
            color: n.color,
            ...(n.texto.trim() ? { texto: n.texto.trim() } : {}),
          })),
        },
      }
    }),
  }
}

// Lo que falta, dicho con los nombres de la pantalla (la base valida todo lo demás)
export function problemaCriterios(t: TablaPersonalizada, b: BorradorCriteriosTabla): string | null {
  for (const [k, escala] of Object.entries(b.escalas)) {
    const nombre = t.columnas.find((c) => `c${c.id}` === k)?.nombre
    if (escala.some((n) => !n.nombre.trim())) return `Escribe el nombre de cada nivel de «${nombre}».`
  }
  for (const { columna, calculo } of matricesDe(t)) {
    for (const y of b.escalas[calculo.eje_y]) {
      for (const x of b.escalas[calculo.eje_x]) {
        const v = numeroEscrito(b.matrices[columna.id].celdas[`${y.id}|${x.id}`] ?? '')
        if (v === null || v < 1 || v > TOPE_CRUCE)
          return `«${columna.nombre}»: escribe un valor de 1 a ${TOPE_CRUCE} donde se cruzan ${y.nombre} y ${x.nombre}.${columna.archivada ? ' Esa matriz está archivada: hazlo desde “Editar estructura”.' : ''}`
      }
    }
  }
  return null
}

const lista = (nombres: string[]) => nombres.map((n) => `«${n}»`).join(', ')

// Qué va a pasar al guardar (para la confirmación); vacío si no cambió nada
export function avisosCriterios(t: TablaPersonalizada, b: BorradorCriteriosTabla): string[] {
  const avisos: string[] = []
  const nuevo = disenoConCriterios(t, b)
  for (const c of t.columnas) {
    const n = nuevo.columnas.find((x) => x.id === c.id)!
    if (b.escalas[`c${c.id}`]) {
      const agregadas = n.opciones.filter((o) => o.origen === null).map((o) => o.nombre.trim())
      const quitadas = c.opciones.filter((o) => !n.opciones.some((x) => x.origen === o))
      for (const o of n.opciones) {
        if (o.origen !== null && o.nombre.trim() !== o.origen)
          avisos.push(
            `${c.nombre}: «${o.origen}» pasa a llamarse «${o.nombre.trim()}», también en los registros que ya la usan.`,
          )
      }
      if (agregadas.length) avisos.push(`${c.nombre}: se agrega ${lista(agregadas)}.`)
      if (quitadas.length) avisos.push(`${c.nombre}: se quita ${lista(quitadas)} (solo si ningún registro la usa).`)
      if (n.opciones.some((o) => o.descripcion.trim() !== ((o.origen !== null && c.descripciones[o.origen]) || '')))
        avisos.push(`${c.nombre}: cambian las descripciones (botón “i”).`)
    }
    if (c.calculo?.tipo === 'matriz' && n.calculo?.tipo === 'matriz') {
      // Con las mismas opciones, se comparan los valores; si cambiaron, ya se avisó arriba
      const antes = c.calculo.celdas
      const ahora = n.calculo.celdas
      if (Object.keys({ ...antes, ...ahora }).some((k) => antes[k] !== ahora[k]))
        avisos.push(
          `Cambia la matriz de cálculo de «${c.nombre}»: el nivel de sus registros se calcula con los valores nuevos.`,
        )
      const texto = (ns: CalculoMatriz['niveles']) =>
        JSON.stringify(ns.map((x, i) => [x.nombre, i === ns.length - 1 ? TOPE_CRUCE : x.max, x.color, x.texto ?? '']))
      if (texto(c.calculo.niveles) !== texto(n.calculo.niveles)) avisos.push(`Cambian los niveles de «${c.nombre}».`)
    }
  }
  return avisos
}
