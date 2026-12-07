import { supabase } from './supabase'
import type {
  ColumnaOriginal,
  ColumnaPersonalizada,
  DisenoTabla,
  EstructuraMatrices,
  MatrizEditable,
  OriginalBorrador,
  TablaPersonalizada,
} from '../types/tablas'

// Tablas creadas desde el sitio. La definición se lee de tablas_personalizadas y columnas_personalizadas
// (los visitantes solo ven las publicadas); crearlas y eliminarlas solo con las funciones de la base,
// que exigen ser editor. Los registros de cada una se leen y escriben con tablaRegistros('tp_<id>').

export const tablaFisica = (id: number) => `tp_${id}`

export async function listarTablas(): Promise<TablaPersonalizada[]> {
  const { data, error } = await supabase
    .from('tablas_personalizadas')
    .select(
      'id, nombre, nombre_registro, descripcion, publicada, columnas_personalizadas(id, nombre, tipo, obligatoria, opciones, orden, archivada, relacion, calculo)',
    )
    .order('id')
  if (error) throw new Error(`Tablas creadas: ${error.message}`)
  return data.map((t) => ({
    id: t.id,
    nombre: t.nombre,
    nombreRegistro: t.nombre_registro,
    descripcion: t.descripcion,
    publicada: t.publicada,
    columnas: [...(t.columnas_personalizadas as ColumnaPersonalizada[])]
      .map((c) => ({ ...c, archivada: c.archivada ?? false, relacion: c.relacion ?? null, calculo: c.calculo ?? null }))
      .sort((a, b) => a.orden - b.orden),
  }))
}

// Devuelve el id de la tabla nueva
// Lo que esperan crear_tabla_personalizada y modificar_tabla_personalizada
const datosDe = (d: DisenoTabla) => ({
  nombre: d.nombre,
  nombre_registro: d.nombreRegistro,
  descripcion: d.descripcion,
  columnas: d.columnas.map((c) => ({
    id: c.id,
    // Clave en el diseñador: los cálculos se refieren a las columnas por ella
    ref: c.clave,
    nombre: c.nombre,
    tipo: c.tipo,
    obligatoria: c.obligatoria,
    archivada: c.archivada,
    ...(c.tipo === 'opciones' ? { opciones: opcionesDe(c.opciones) } : {}),
    ...(c.tipo === 'relacion' ? { relacion: c.relacion } : {}),
    ...(c.tipo === 'calculada' ? { calculo: c.calculo } : {}),
  })),
})

// menu: clave del menú donde va su botón
export async function crearTabla(d: DisenoTabla, menu: string): Promise<number> {
  const { data, error } = await supabase.rpc('crear_tabla_personalizada', { p: { menu, ...datosDe(d) } })
  if (error) throw new Error(error.message)
  return Number(data)
}

// Columnas propias y encabezados de las matrices originales (sin la migración: ninguna)
export async function leerEstructuraMatrices(): Promise<EstructuraMatrices> {
  const [cols, orig] = await Promise.all([
    supabase
      .from('columnas_personalizadas')
      .select('id, nombre, tipo, obligatoria, opciones, orden, archivada, relacion, calculo, matriz')
      .not('matriz', 'is', null)
      .order('orden'),
    supabase.from('columnas_matriz').select('matriz, clave, titulo, oculta'),
  ])
  const estructura: EstructuraMatrices = { columnas: {}, originales: {} }
  for (const c of cols.data ?? []) {
    const m = c.matriz as MatrizEditable
    estructura.columnas[m] = [...(estructura.columnas[m] ?? []), c as ColumnaPersonalizada]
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
        .filter((o) => o.titulo.trim() || o.oculta)
        .map((o) => ({ clave: o.clave, titulo: o.titulo.trim() || null, oculta: o.oculta })),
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

// "Peligroso\nNo peligroso\n" → ["Peligroso", "No peligroso"]
export const opcionesDe = (texto: string) =>
  texto
    .split('\n')
    .map((o) => o.trim())
    .filter(Boolean)
