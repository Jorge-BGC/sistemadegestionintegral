import { supabase } from './supabase'
import type { OrigenHistorial } from '../types/registros'
import { PREFIJO_COMENTARIO } from '../utils/historial'

// Historial de cambios de los registros (migración 20261207000000). Lo escribe la base con un disparador;
// aquí solo se lee (editores) y se restauran borrados (30 días).

export type AccionHistorial = 'alta' | 'cambio' | 'borrado' | 'restaurado'

export type Movimiento = {
  id: number
  fecha: string
  // null = el sistema (tareas automáticas)
  usuario: string | null
  registroId: number
  accion: AccionHistorial
  // alta, borrado y restaurado: el registro completo; cambio: { campo: [antes, después] }
  datos: Record<string, unknown>
  // En un borrado: cuándo se restauró
  restaurado: string | null
}

export const DIAS_RESTAURAR = 30
export const LIMITE_MOVIMIENTOS = 200

const deFila = (f: Record<string, unknown>): Movimiento => ({
  id: f.id as number,
  fecha: f.fecha as string,
  usuario: (f.usuario as string | null) ?? null,
  registroId: f.registro_id as number,
  accion: f.accion as AccionHistorial,
  datos: (f.datos as Record<string, unknown>) ?? {},
  restaurado: (f.restaurado as string | null) ?? null,
})

function consulta(origen: OrigenHistorial) {
  let c = supabase
    .from('historial_registros')
    .select('id, fecha, usuario, registro_id, accion, datos, restaurado')
    .eq('tabla', origen.tabla)
  if (Object.keys(origen.filtro).length) c = c.contains('filtro', origen.filtro)
  return c
}

// Los movimientos de un registro, o de toda la matriz (los más recientes primero)
export async function movimientos(origen: OrigenHistorial, registroId?: number): Promise<Movimiento[]> {
  let c = consulta(origen)
  if (registroId !== undefined) c = c.eq('registro_id', registroId)
  const { data, error } = await c
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
    .limit(LIMITE_MOVIMIENTOS)
  if (error) throw new Error(`Historial: ${error.message}`)
  return (data as Record<string, unknown>[]).map(deFila)
}

// Borrados de los últimos 30 días que todavía no se restauran
export async function borradosRecientes(origen: OrigenHistorial): Promise<Movimiento[]> {
  const desde = new Date(Date.now() - DIAS_RESTAURAR * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await consulta(origen)
    .eq('accion', 'borrado')
    .is('restaurado', null)
    .gte('fecha', desde)
    .order('fecha', { ascending: false })
  if (error) throw new Error(`Historial: ${error.message}`)
  return (data as Record<string, unknown>[]).map(deFila)
}

// Hasta cuándo se puede restaurar un borrado
export const restaurableHasta = (m: Movimiento) =>
  new Date(new Date(m.fecha).getTime() + DIAS_RESTAURAR * 24 * 60 * 60 * 1000)

export async function restaurar(movimiento: number) {
  const { error } = await supabase.rpc('restaurar_registro', { p_movimiento: movimiento })
  if (error) throw new Error(error.message)
}

// "Volver al valor anterior" de un cambio: un solo campo del registro vuelve a como estaba (queda en el borrador).
// Los campos que la base calcula sola (ocurrencia, nivel, columnas calculadas…) se vuelven a calcular al guardar:
// en ese caso no cambia nada y devuelve 'calculado'.
export async function volverValor(tabla: string, registroId: number, campo: string, valor: unknown) {
  if (campo.startsWith(PREFIJO_COMENTARIO)) return volverComentario(tabla, registroId, campo.slice(PREFIJO_COMENTARIO.length), valor)
  const { data, error } = await supabase
    .from(tabla)
    .update({ [campo]: valor })
    .eq('id', registroId)
    .select(campo)
  if (error) throw new Error(error.message)
  const filas = (data ?? []) as unknown as Record<string, unknown>[]
  if (!filas.length) throw new Error('El registro ya no existe (se borró). Si todavía se puede, restáuralo primero desde «Borrados».')
  return JSON.stringify(filas[0][campo] ?? null) === JSON.stringify(valor ?? null) ? 'ok' : 'calculado'
}

// Un comentario (botón "i") vuelve a como estaba; los demás comentarios del registro quedan como están ahora
async function volverComentario(tabla: string, registroId: number, columna: string, valor: unknown) {
  const { data, error } = await supabase.from(tabla).select('comentarios').eq('id', registroId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('El registro ya no existe (se borró). Si todavía se puede, restáuralo primero desde «Borrados».')
  const actuales = (data as { comentarios: Record<string, string> | null }).comentarios
  const nuevos: Record<string, string> = { ...(actuales ?? {}) }
  if (typeof valor === 'string' && valor.trim()) nuevos[columna] = valor
  else delete nuevos[columna]
  const { error: e } = await supabase
    .from(tabla)
    .update({ comentarios: Object.keys(nuevos).length ? nuevos : null })
    .eq('id', registroId)
  if (e) throw new Error(e.message)
  return 'ok' as const
}

// ── Actividad reciente: los movimientos de todas las tablas juntas (solo editores)

export type MovimientoTabla = Movimiento & {
  // De qué tabla y matriz es ('riesgos' con { proceso: 'TI' }, 'tp_7'…)
  tabla: string
  filtro: Record<string, string> | null
}

export const LIMITE_ACTIVIDAD = 100

// Los más recientes de estas tablas, de `desde` en adelante (para "Cargar más"). conSistema: también los cálculos
// automáticos (usuario vacío)
export async function actividadReciente(tablas: string[], conSistema: boolean, desde = 0): Promise<MovimientoTabla[]> {
  let c = supabase
    .from('historial_registros')
    .select('id, fecha, usuario, tabla, filtro, registro_id, accion, datos, restaurado')
    .in('tabla', tablas)
  if (!conSistema) c = c.not('usuario', 'is', null)
  const { data, error } = await c
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
    .range(desde, desde + LIMITE_ACTIVIDAD - 1)
  if (error) throw new Error(`Actividad reciente: ${error.message}`)
  return (data as Record<string, unknown>[]).map((f) => ({
    ...deFila(f),
    tabla: f.tabla as string,
    filtro: (f.filtro as Record<string, string> | null) ?? null,
  }))
}
