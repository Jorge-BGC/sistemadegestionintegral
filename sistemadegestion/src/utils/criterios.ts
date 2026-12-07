import { nombreNivel } from './nivel'
import type {
  BorradorCriterios,
  DatosCriterios,
  DefinicionCriterios,
  NivelEscalaBorrador,
  NivelResultadoBorrador,
} from '../types/criterios'
import type { Escala } from '../types/registros'

// Borrador de la pantalla "Criterios de evaluación" (todo como texto, tal como se escribe) y su conversión
// a lo que espera guardar_criterios. La base valida todo; aquí solo lo necesario para dibujar mientras se edita.

const entero = (t: string) => (/^\d+$/.test(t.trim()) ? Number(t) : null)

let siguiente = 0
// Id para un nivel nuevo (no choca con los "n3" de los niveles guardados)
export const idNuevo = () => `nuevo${++siguiente}`

// ── De lo guardado al borrador

const escalaBorrador = (escala: Escala[], regla: 'meses' | 'hasta' | null): NivelEscalaBorrador[] =>
  escala.map((e) => ({
    id: `n${e.numero}`,
    origen: e.numero,
    nombre: e.valor.split(':').slice(1).join(':').trim(),
    descripcion: e.descripcion,
    regla: regla && e[regla] != null ? String(e[regla]) : '',
  }))

export function borradorDe(def: DefinicionCriterios, d: DatosCriterios): BorradorCriterios {
  const ejeY = escalaBorrador(d.ejeY, null)
  const ejeX = escalaBorrador(
    d.ejeX,
    def.automatico === 'probabilidad' ? 'meses' : def.automatico === 'frecuencia' ? 'hasta' : null,
  )
  const celdas: Record<string, string> = {}
  for (const y of ejeY) {
    for (const x of ejeX) {
      const v = d.matriz.get(claveBase(def, y.origen!, x.origen!))
      if (v !== undefined) celdas[`${y.id}|${x.id}`] = String(v)
    }
  }
  const niveles = d.rangos.map((r, i) => {
    const corte = r.descripcion.indexOf(':')
    return {
      id: `r${i}`,
      nombre: nombreNivel(r.descripcion),
      texto: corte < 0 ? '' : r.descripcion.slice(corte + 1).trim(),
      max: String(r.max),
      color: r.color,
      destacado: r.destacado,
    }
  })
  return { ejeY, ejeX, celdas, niveles, frecMeses: String(d.parametros.frec_meses) }
}

// Clave de la celda en la base ("severidad-probabilidad", "frecuencia-severidad")
export const claveBase = (def: DefinicionCriterios, y: number, x: number) =>
  def.matriz.ejeYPrimero ? `${y}-${x}` : `${x}-${y}`

// ── Del borrador a guardar_criterios

const escalaAEnviar = (niveles: NivelEscalaBorrador[], regla: 'meses' | 'hasta' | null) =>
  niveles.map((n) => ({
    origen: n.origen,
    nombre: n.nombre,
    descripcion: n.descripcion,
    ...(regla ? { [regla]: entero(n.regla) } : {}),
  }))

export function datosAEnviar(def: DefinicionCriterios, b: BorradorCriterios) {
  const reglaX = def.automatico === 'probabilidad' ? 'meses' : def.automatico === 'frecuencia' ? 'hasta' : null
  const celdas: Record<string, number | null> = {}
  b.ejeY.forEach((y, i) =>
    b.ejeX.forEach((x, j) => {
      celdas[claveBase(def, i + 1, j + 1)] = entero(b.celdas[`${y.id}|${x.id}`] ?? '')
    }),
  )
  return {
    escalas: {
      [def.ejeY.columna]: escalaAEnviar(b.ejeY, null),
      [def.ejeX.columna]: escalaAEnviar(b.ejeX, reglaX),
    },
    celdas,
    niveles: b.niveles.map((n, i) => ({
      nombre: n.nombre,
      texto: n.texto,
      max: i === b.niveles.length - 1 ? null : entero(n.max),
      color: n.color,
      destacado: n.destacado,
    })),
    ...(def.automatico === 'frecuencia' ? { frec_meses: entero(b.frecMeses) } : {}),
  }
}

// ── Para dibujar mientras se edita

// Valor más alto de la matriz (y donde termina el último nivel): una por celda
export const maximoDe = (b: Pick<BorradorCriterios, 'ejeY' | 'ejeX'>) => b.ejeY.length * b.ejeX.length

// Dónde empieza cada nivel: en 1 el primero; los demás, uno después de donde termina el anterior
export const inicios = (niveles: NivelResultadoBorrador[]) =>
  niveles.map((_, i) => (i === 0 ? 1 : (entero(niveles[i - 1].max) ?? NaN) + 1))

// Nivel en que cae un valor de la matriz según el borrador (para el color de la celda)
export function nivelDeValor(niveles: NivelResultadoBorrador[], maximo: number, valor: number) {
  const desde = inicios(niveles)
  return (
    niveles.find((n, i) => {
      const hasta = i === niveles.length - 1 ? maximo : entero(n.max)
      return hasta !== null && valor >= desde[i] && valor <= hasta
    }) ?? null
  )
}

// "1 mes" / "3 meses" según lo escrito
export const palabraMeses = (t: string) => (entero(t) === 1 ? 'mes' : 'meses')

export const numeroEscrito = entero

// Renglones de un campo de texto según lo escrito (para no cortar descripciones largas): de min a 8
export const renglones = (texto: string, min: number, porRenglon = 55) =>
  Math.min(8, Math.max(min, Math.ceil(texto.length / porRenglon) + 1))
