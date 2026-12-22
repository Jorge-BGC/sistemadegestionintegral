import { calculoConClaves } from './calculos'
import type {
  Calculo,
  ColumnaBorrador,
  ColumnaPersonalizada,
  DisenoTabla,
  OpcionBorrador,
  TablaPersonalizada,
} from '../types/tablas'

// Diseño editable de una tabla creada (lo usan "Editar estructura" y "Criterios de evaluación")

let siguiente = 0
export const opcionNueva = (nombre = ''): OpcionBorrador => ({
  id: `op${++siguiente}`,
  origen: null,
  nombre,
  descripcion: '',
})

export const columnaNueva = (): ColumnaBorrador => ({
  clave: `col${++siguiente}`,
  id: null,
  tipoGuardado: null,
  nombre: '',
  tipo: 'texto',
  obligatoria: false,
  opciones: [opcionNueva(), opcionNueva()],
  archivada: false,
  relacion: '',
  calculo: null,
  comentario: false,
})

// Columnas guardadas → editables
export const columnasDe = (columnas: ColumnaPersonalizada[]): ColumnaBorrador[] =>
  columnas.map((c) => ({
    clave: `g${c.id}`,
    id: c.id,
    tipoGuardado: c.tipo,
    nombre: c.nombre,
    tipo: c.tipo,
    obligatoria: c.obligatoria,
    opciones: c.opciones.map((o) => ({
      id: `op${++siguiente}`,
      origen: o,
      nombre: o,
      descripcion: c.descripciones[o] ?? '',
    })),
    archivada: c.archivada,
    relacion: c.relacion ?? '',
    comentario: c.comentario,
    // Las referencias guardadas ("c12") pasan a la clave de la columna en el diseñador ("g12"); las columnas
    // originales de una matriz ("severidad") a "o:severidad" (migración 20261222070000)
    calculo: c.calculo
      ? calculoConClaves(c.calculo, (campo) => (/^c\d+$/.test(campo) ? `g${campo.slice(1)}` : `o:${campo}`))
      : null,
  }))

// Tabla guardada → diseño editable
export const disenoDe = (t: TablaPersonalizada): DisenoTabla => ({
  nombre: t.nombre,
  nombreRegistro: t.nombreRegistro,
  descripcion: t.descripcion,
  informacionVisual: t.informacionVisual,
  columnas: columnasDe(t.columnas),
})

// Las celdas de una matriz se guardan por posición ("2-3"): si las opciones de un eje cambian de lugar, se insertan
// o se quitan, cada valor sigue a su opción (las nuevas quedan sin valor)
function celdasMovidas(
  celdas: Record<string, number>,
  eje: 'y' | 'x',
  antes: OpcionBorrador[],
  ahora: OpcionBorrador[],
) {
  const movidas: Record<string, number> = {}
  for (const [clave, valor] of Object.entries(celdas)) {
    const [y, x] = clave.split('-').map(Number)
    const opcion = antes[(eje === 'y' ? y : x) - 1]
    const lugar = opcion ? ahora.findIndex((o) => o.id === opcion.id) + 1 : 0
    if (lugar) movidas[eje === 'y' ? `${lugar}-${x}` : `${y}-${lugar}`] = valor
  }
  return movidas
}

// Cambia las opciones de una lista y acomoda las matrices de cruce que la usan
export function conOpciones(columnas: ColumnaBorrador[], clave: string, opciones: OpcionBorrador[]): ColumnaBorrador[] {
  const antes = columnas.find((c) => c.clave === clave)?.opciones ?? []
  return columnas.map((c) => {
    if (c.clave === clave) return { ...c, opciones }
    const k: Calculo | null = c.calculo
    if (k?.tipo !== 'matriz' || (k.eje_y !== clave && k.eje_x !== clave)) return c
    return { ...c, calculo: { ...k, celdas: celdasMovidas(k.celdas, k.eje_y === clave ? 'y' : 'x', antes, opciones) } }
  })
}

// Qué falta o sobra en las opciones de una lista (la base valida todo lo demás)
export function problemaOpciones(c: ColumnaBorrador) {
  const nombres = c.opciones.map((o) => o.nombre.trim().toLowerCase())
  if (nombres.length < 2) return `Escribe al menos dos opciones para «${c.nombre.trim()}».`
  if (nombres.some((n) => !n)) return `Hay una opción sin nombre en «${c.nombre.trim()}»: escríbelo o quítala.`
  if (new Set(nombres).size < nombres.length) return `«${c.nombre.trim()}» tiene opciones repetidas.`
  return null
}
