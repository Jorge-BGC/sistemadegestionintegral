import { claveBase } from './criterios'
import type { BorradorCriteriosTabla } from './criteriosTabla'
import type { Resaltado } from '../services/resaltado'
import type { BorradorCriterios, CambioCriterio, DefinicionCriterios, NivelEscalaBorrador } from '../types/criterios'

// «Volver a como estaba»: carga en la pantalla de criterios lo que había antes de un cambio del historial, para
// revisarlo y guardarlo como cualquier otro cambio (con su confirmación). Solo se ofrece en el último cambio de
// cada parte. No se puede si ese cambio agregó o quitó niveles: eso cambió el número de los registros, y volver
// atrás lo tiene que hacer una persona insertando o quitando el nivel (la pantalla lo dice).

export type Deshecho<B> = { borrador: B; resaltado?: Resaltado } | { error: string }

const SIN_NIVELES =
  'ese cambio agregó o quitó niveles (y movió los registros de nivel); para regresarlo, edita los criterios e inserta o quita el nivel a mano'
const OTRO_TAMANO =
  'desde ese cambio, una escala ganó o perdió niveles y la matriz tiene otro tamaño; para regresarla, edítala a mano'

// Los cambios que se pueden deshacer: el más reciente de cada parte (el historial viene del más reciente)
export function deshacibles(cambios: CambioCriterio[]) {
  const vistos = new Set<string>()
  const ids = new Set<number>()
  for (const c of cambios) {
    if (vistos.has(c.criterio)) continue
    vistos.add(c.criterio)
    if (c.antes !== undefined && c.antes !== null) ids.add(c.id)
  }
  return ids
}

// Un nivel de escala como lo guarda la base ("3: Moderado", su descripción y su regla) → borrador, conservando
// el id y el origen del nivel que hoy está en ese lugar
type FilaEscala = { valor: string; descripcion: string; meses?: number | null; hasta?: number | null }
function escalaComoEstaba(actual: NivelEscalaBorrador[], antes: FilaEscala[], regla: 'meses' | 'hasta' | null) {
  if (antes.length !== actual.length) return null
  return actual.map((n, i) => ({
    ...n,
    nombre: antes[i].valor.split(':').slice(1).join(':').trim(),
    descripcion: antes[i].descripcion,
    regla: regla && antes[i][regla] != null ? String(antes[i][regla]) : '',
  }))
}

const esResaltado = (v: unknown): v is Resaltado =>
  !!v && typeof v === 'object' && 'activo' in v && 'color' in v && 'cantidad' in v && 'unidad' in v

// Criterios de una sección (Riesgos, Oportunidades, Aspectos)
export function deshacerEnSeccion(
  def: DefinicionCriterios,
  actual: BorradorCriterios,
  c: CambioCriterio,
): Deshecho<BorradorCriterios> {
  const antes = c.antes
  if (c.criterio.startsWith('resaltado:')) {
    return esResaltado(antes) ? { borrador: actual, resaltado: antes } : { error: 'no se encontró cómo estaba' }
  }
  if (c.criterio === 'parametros') {
    const meses = (antes as { frec_meses?: number } | null)?.frec_meses
    return meses ? { borrador: { ...actual, frecMeses: String(meses) } } : { error: 'no se encontró cómo estaba' }
  }
  if (c.criterio.startsWith('matriz:')) {
    const celdas: Record<string, string> = {}
    const valores = antes as Record<string, number>
    if (Object.keys(valores).length !== actual.ejeY.length * actual.ejeX.length) return { error: OTRO_TAMANO }
    for (const [i, y] of actual.ejeY.entries()) {
      for (const [j, x] of actual.ejeX.entries()) {
        const v = valores[claveBase(def, i + 1, j + 1)]
        if (v === undefined) return { error: OTRO_TAMANO }
        celdas[`${y.id}|${x.id}`] = String(v)
      }
    }
    return { borrador: { ...actual, celdas } }
  }
  if (c.criterio.startsWith('rangos:')) {
    const filas = antes as { rango: string; descripcion: string; color: string; destacado: boolean }[]
    const niveles = filas.map((r, i) => {
      const corte = r.descripcion.indexOf(':')
      return {
        id: `deshacer${i}`,
        nombre: corte < 0 ? r.descripcion : r.descripcion.slice(0, corte).trim(),
        texto: corte < 0 ? '' : r.descripcion.slice(corte + 1).trim(),
        max: r.rango.split(' al ')[1] ?? '',
        color: r.color,
        destacado: r.destacado,
      }
    })
    // Si la matriz cambió de tamaño, el último nivel ya no termina donde terminaba: la base lo ajusta al guardar
    return { borrador: { ...actual, niveles } }
  }
  if (c.criterio === `escala:${def.ejeY.tabla}` || c.criterio === `escala:${def.ejeX.tabla}`) {
    const enY = c.criterio === `escala:${def.ejeY.tabla}`
    const regla = enY ? null : def.automatico === 'probabilidad' ? 'meses' : def.automatico === 'frecuencia' ? 'hasta' : null
    const escala = escalaComoEstaba(enY ? actual.ejeY : actual.ejeX, antes as FilaEscala[], regla)
    if (!escala) return { error: SIN_NIVELES }
    return { borrador: enY ? { ...actual, ejeY: escala } : { ...actual, ejeX: escala } }
  }
  return { error: 'este cambio no se puede deshacer desde aquí' }
}

// Criterios de una tabla creada ("tabla:<id>:matriz:<columna>", ":niveles:", ":escala:", "resaltado:tp_<id>")
export function deshacerEnTabla(actual: BorradorCriteriosTabla, c: CambioCriterio): Deshecho<BorradorCriteriosTabla> {
  const antes = c.antes
  if (c.criterio.startsWith('resaltado:')) {
    return esResaltado(antes) ? { borrador: actual, resaltado: antes } : { error: 'no se encontró cómo estaba' }
  }
  const m = c.criterio.match(/^tabla:\d+:(matriz|niveles|escala):(\d+)$/)
  if (!m) return { error: 'este cambio no se puede deshacer desde aquí' }
  const [, parte, id] = m
  if (parte === 'escala') {
    const actualEscala = actual.escalas[`c${id}`]
    const a = antes as { opciones?: string[]; descripciones?: Record<string, string> } | null
    if (!actualEscala || !a?.opciones) return { error: 'esa lista ya no forma parte de una matriz de cruce' }
    if (a.opciones.length !== actualEscala.length) return { error: SIN_NIVELES }
    const escala = actualEscala.map((n, i) => ({
      ...n,
      nombre: a.opciones![i],
      descripcion: a.descripciones?.[a.opciones![i]] ?? '',
    }))
    return { borrador: { ...actual, escalas: { ...actual.escalas, [`c${id}`]: escala } } }
  }
  const matriz = actual.matrices[Number(id)]
  if (!matriz) return { error: 'esa matriz de cruce ya no está en la tabla' }
  if (parte === 'matriz') {
    const celdasAntes = (antes as { celdas?: Record<string, number> } | null)?.celdas
    if (!celdasAntes) return { error: 'no se encontró cómo estaba' }
    const celdas = Object.fromEntries(
      Object.entries(celdasAntes).map(([k, v]) => [k.replace(/^(\d+)-(\d+)$/, 'n$1|n$2'), String(v)]),
    )
    if (Object.keys(celdas).length !== Object.keys(matriz.celdas).length) return { error: OTRO_TAMANO }
    return { borrador: { ...actual, matrices: { ...actual.matrices, [id]: { ...matriz, celdas } } } }
  }
  const niveles = (antes as { nombre: string; max: number; color: string; texto?: string }[] | null) ?? []
  if (!niveles.length) return { error: 'no se encontró cómo estaba' }
  return {
    borrador: {
      ...actual,
      matrices: {
        ...actual.matrices,
        [id]: {
          ...matriz,
          niveles: niveles.map((n, i) => ({
            id: `deshacer${i}`,
            nombre: n.nombre,
            texto: n.texto ?? '',
            max: String(n.max),
            color: n.color,
            destacado: false,
          })),
        },
      },
    },
  }
}
