import { supabase } from './supabase'
import type { Documento } from './documentos'
import type { DatosProceso, ElementoCreado, TipoElemento } from '../types/tablas'

// Botones creados desde el sitio con "Crear": páginas con botones, tablas y archivos. Se leen de
// elementos_creados (los visitantes solo ven los publicados); crearlos y eliminarlos solo con las funciones
// de la base, que exigen ser editor y solo eliminan botones vacíos.

export const menuDePagina = (id: number) => `menu_${id}`

export async function listarElementos(): Promise<ElementoCreado[]> {
  const { data, error } = await supabase
    .from('elementos_creados')
    .select('id, menu, nombre, tipo, tabla_id, publicada')
    .order('id')
  if (error) throw new Error(`Botones creados: ${error.message}`)
  return data.map((e) => ({
    id: e.id,
    menu: e.menu,
    nombre: e.nombre,
    tipo: e.tipo as TipoElemento,
    tablaId: e.tabla_id,
    publicada: e.publicada,
  }))
}

// Página o archivo (las tablas se crean con crearTabla). Devuelve el id del botón.
export async function crearElemento(menu: string, nombre: string, tipo: 'menu' | 'archivo'): Promise<number> {
  const { data, error } = await supabase.rpc('crear_elemento', { p_menu: menu, p_nombre: nombre, p_tipo: tipo })
  if (error) throw new Error(error.message)
  return Number(data)
}

// Pasa un botón creado a otro menú (migración 20261222010000): la base valida el destino, el nombre y que una página
// no quede dentro de sí misma, y lleva con él su nombre, color, icono y si está oculto
export async function moverElemento(id: number, menu: string) {
  const { error } = await supabase.rpc('mover_elemento', { p_id: id, p_menu: menu })
  if (error?.code === 'PGRST202') throw new Error('la base todavía no permite mover botones (falta su migración)')
  if (error) throw new Error(error.message)
}

// Proceso (Matriz de Riesgos) o área (Matriz de Aspectos) nuevos, con sus datos (migración 20261222060000).
// Devuelve el id del botón.
export async function crearProceso(tipo: 'proceso' | 'area', nombre: string, datos: DatosProceso): Promise<number> {
  const { data, error } = await supabase.rpc('crear_proceso', { p_tipo: tipo, p_nombre: nombre, p_datos: aBase(datos) })
  if (error?.code === 'PGRST202') throw new Error('la base todavía no permite crear procesos ni áreas (falta su migración)')
  if (error) throw new Error(error.message)
  return Number(data)
}

export async function guardarDatosProceso(id: number, datos: DatosProceso) {
  const { error } = await supabase.rpc('guardar_datos_proceso', { p_id: id, p_datos: aBase(datos) })
  if (error) throw new Error(error.message)
}

const aBase = (d: DatosProceso) => ({ procesos: d.procesos, actividades: d.actividades, proceso_riesgos: d.procesoRiesgos })

// Datos de los procesos y áreas creados, por id del botón (sin la migración: ninguno)
export async function leerDatosProcesos(): Promise<Map<number, DatosProceso>> {
  const { data, error } = await supabase
    .from('datos_procesos_creados')
    .select('elemento_id, procesos, actividades, proceso_riesgos')
  if (error?.code === 'PGRST205' || error?.code === '42P01') return new Map()
  if (error) throw new Error(`Datos de los procesos creados: ${error.message}`)
  return new Map(
    data.map((d) => [
      d.elemento_id as number,
      { procesos: d.procesos ?? [], actividades: d.actividades ?? [], procesoRiesgos: d.proceso_riesgos ?? null },
    ]),
  )
}

export async function eliminarElemento(id: number) {
  const { error } = await supabase.rpc('eliminar_elemento', { p_id: id })
  if (error) throw new Error(error.message)
}

// El archivo de un botón tipo "archivo": misma pantalla que la Política Integral, una fila por botón
export const documentoDe = (e: ElementoCreado): Documento => ({
  titulo: e.nombre,
  tabla: 'archivos_creados',
  bucket: 'archivos-creados',
  fila: { clave: `e${e.id}` },
})
