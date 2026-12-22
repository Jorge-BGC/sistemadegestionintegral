import { supabase } from './supabase'
import type {
  ColumnaOriginal,
  ColumnaPersonalizada,
  DisenoTabla,
  EstructuraMatrices,
  MatrizEditable,
  OpcionBorrador,
  OriginalBorrador,
  TablaPersonalizada,
} from '../types/tablas'

// Tablas creadas desde el sitio. La definición se lee de tablas_personalizadas y columnas_personalizadas
// (los visitantes solo ven las publicadas); crearlas y eliminarlas solo con las funciones de la base,
// que exigen ser editor. Los registros de cada una se leen y escriben con tablaRegistros('tp_<id>').

export const tablaFisica = (id: number) => `tp_${id}`

const conDefectos = (c: ColumnaPersonalizada): ColumnaPersonalizada => ({
  ...c,
  descripciones: c.descripciones ?? {},
  archivada: c.archivada ?? false,
  relacion: c.relacion ?? null,
  calculo: c.calculo ?? null,
  comentario: c.comentario ?? false,
})

export async function listarTablas(): Promise<TablaPersonalizada[]> {
  const { data, error } = await supabase
    .from('tablas_personalizadas')
    .select('id, nombre, nombre_registro, descripcion, publicada, informacion_visual, columnas_personalizadas(*)')
    .order('id')
  if (error) throw new Error(`Tablas creadas: ${error.message}`)
  return data.map((t) => ({
    id: t.id,
    nombre: t.nombre,
    nombreRegistro: t.nombre_registro,
    descripcion: t.descripcion,
    publicada: t.publicada,
    informacionVisual: t.informacion_visual,
    columnas: [...(t.columnas_personalizadas as ColumnaPersonalizada[])]
      .map(conDefectos)
      .sort((a, b) => a.orden - b.orden),
  }))
}

// De qué opción guardada viene cada una y qué significa (la base acompaña los registros al renombrar)
const opcionesAEnviar = (opciones: OpcionBorrador[]) => ({
  opciones: opciones.map((o) => o.nombre.trim()),
  opciones_origen: opciones.map((o) => o.origen),
  descripciones: Object.fromEntries(
    opciones.filter((o) => o.descripcion.trim()).map((o) => [o.nombre.trim(), o.descripcion.trim()]),
  ),
})

// Lo que esperan crear_tabla_personalizada y modificar_tabla_personalizada
const datosDe = (d: DisenoTabla) => ({
  nombre: d.nombre,
  nombre_registro: d.nombreRegistro,
  descripcion: d.descripcion,
  informacion_visual: d.informacionVisual,
  columnas: d.columnas.map((c) => ({
    id: c.id,
    // Clave en el diseñador: los cálculos se refieren a las columnas por ella
    ref: c.clave,
    nombre: c.nombre,
    tipo: c.tipo,
    obligatoria: c.obligatoria,
    archivada: c.archivada,
    comentario: c.comentario,
    ...(c.tipo === 'opciones' ? opcionesAEnviar(c.opciones) : {}),
    ...(c.tipo === 'relacion' ? { relacion: c.relacion } : {}),
    ...(c.tipo === 'calculada' ? { calculo: c.calculo } : {}),
  })),
})

// Devuelve el id de la tabla nueva. menu: clave del menú donde va su botón
export async function crearTabla(d: DisenoTabla, menu: string): Promise<number> {
  const { data, error } = await supabase.rpc('crear_tabla_personalizada', { p: { menu, ...datosDe(d) } })
  if (error) throw new Error(error.message)
  return Number(data)
}

// Columnas propias y encabezados de las matrices originales (sin la migración: ninguna)
export async function leerEstructuraMatrices(): Promise<EstructuraMatrices> {
  const [cols, orig] = await Promise.all([
    supabase.from('columnas_personalizadas').select('*').not('matriz', 'is', null).order('orden'),
    // Todas sus columnas: sin la migración 20261222020000 no está "comentario"
    supabase.from('columnas_matriz').select('*'),
  ])
  const estructura: EstructuraMatrices = { columnas: {}, originales: {} }
  for (const c of cols.data ?? []) {
    const m = c.matriz as MatrizEditable
    estructura.columnas[m] = [...(estructura.columnas[m] ?? []), conDefectos(c as ColumnaPersonalizada)]
  }
  for (const o of orig.data ?? []) {
    const m = o.matriz as MatrizEditable
    estructura.originales[m] = [...(estructura.originales[m] ?? []), o as ColumnaOriginal]
  }
  return estructura
}

// Encabezados y columnas ocultas (solo las que cambiaron) y columnas propias de una matriz
export async function modificarColumnasMatriz(matriz: MatrizEditable, originales: OriginalBorrador[], d: DisenoTabla) {
  const { error } = await supabase.rpc('modificar_columnas_matriz', {
    p_matriz: matriz,
    p: {
      originales: originales
        .filter((o) => o.titulo.trim() || o.oculta || o.comentario)
        .map((o) => ({ clave: o.clave, titulo: o.titulo.trim() || null, oculta: o.oculta, comentario: o.comentario })),
      columnas: datosDe(d).columnas,
    },
  })
  if (error) throw new Error(error.message)
}

// Cambia la estructura de una tabla creada (las columnas guardadas que no vengan se eliminan si no tienen datos)
export async function modificarTabla(id: number, d: DisenoTabla) {
  const { error } = await supabase.rpc('modificar_tabla_personalizada', { p_tabla: id, p: datosDe(d) })
  if (error) throw new Error(error.message)
}

// La API tarda un momento en reconocer una tabla recién creada: se espera a poder leerla (máx. ~10 s)
// (id de una tabla creada, o el nombre de una matriz a la que se le agregaron columnas)
export async function esperarTabla(id: number | string) {
  for (let intento = 0; intento < 20; intento++) {
    const { error } = await supabase
      .from(typeof id === 'number' ? tablaFisica(id) : id)
      .select('*')
      .limit(1)
    if (!error) return
    await new Promise((r) => setTimeout(r, 500))
  }
}

export async function eliminarTabla(id: number) {
  const { error } = await supabase.rpc('eliminar_tabla_personalizada', { p_tabla: id })
  if (error) throw new Error(error.message)
}

// Los valores de una columna en el borrador y en lo publicado (para la vista previa de cambiar su tipo).
// tabla: 'tp_<id>' o el nombre de la matriz; campo: 'c<id>'
export async function valoresColumna(tabla: string, campo: string): Promise<unknown[]> {
  const [borrador, publicado] = await Promise.all([
    supabase.from(tabla).select(campo),
    supabase.from(`${tabla}_publicados`).select(campo),
  ])
  const error = borrador.error ?? publicado.error
  if (error) throw new Error(`Valores de la columna: ${error.message}`)
  const filas = [...(borrador.data ?? []), ...(publicado.data ?? [])] as unknown as Record<string, unknown>[]
  return filas.map((f) => f[campo])
}
