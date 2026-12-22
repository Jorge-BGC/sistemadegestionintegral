import { escala, matriz, nombres, rangos } from './catalogos'
import { tablaRegistros } from './registros'
import { CAMPO_COMENTARIOS } from '../utils/comentarios'
import { supabase } from './supabase'
import type {
  CatalogosRiesgos,
  OcurrenciaRiesgo,
  PendienteConRiesgo,
  PendienteRiesgo,
  Riesgo,
  RiesgoInput,
} from '../types/riesgos'

const COLUMNAS =
  'id, proceso, fecha_incorporacion, tipo_riesgo, fuente_actividad, evento_riesgo, causa, consecuencia_impacto, controles, severidad, probabilidad, folio, efectividad, fecha_ocurrencia, acciones_cerradas'


// Riesgos de un solo proceso
export const tablaRiesgos = (proceso: string) =>
  tablaRegistros<Riesgo, RiesgoInput>('riesgos', COLUMNAS, { proceso }, [CAMPO_COMENTARIOS])

// Todos los riesgos (de todos los procesos) para la Información Visual
export async function listarTodosRiesgos(publicados: boolean): Promise<Riesgo[]> {
  const origen = publicados ? 'riesgos_publicados' : 'riesgos'
  const { data, error } = await supabase.from(origen).select(COLUMNAS).order('id')
  if (error) throw new Error(`Tabla "${origen}": ${error.message}`)
  return data as unknown as Riesgo[]
}

// Matriz, rangos y escalas para calcular niveles y rotular el mapa de calor S×P
export async function cargarDatosVisuales() {
  const [mat, evaluacion, severidad, probabilidad] = await Promise.all([
    matriz('matriz_riesgo', 'severidad', 'probabilidad'),
    rangos('evaluacion_riesgos'),
    escala('severidad_riesgo'),
    escala('probabilidad_riesgo'),
  ])
  return { matriz: mat, evaluacion, severidad, probabilidad }
}

// Todas las ocurrencias de cada riesgo (columna Recurrencia), de las tres fuentes. El editor ve los
// aspectos del borrador; el modo lectura, los publicados. Las materializaciones son hechos: iguales en ambos.
export async function leerOcurrencias(publicados: boolean): Promise<Map<number, OcurrenciaRiesgo[]>> {
  const tablaAspectos = publicados ? 'aspectos_ambientales_publicados' : 'aspectos_ambientales'
  const [directas, aspectos, delAspecto] = await Promise.all([
    supabase.from('materializaciones_riesgo').select('id, riesgo_id, fecha, nota, registrado_por'),
    supabase.from(tablaAspectos).select('id, riesgo_id, tipo_relacion, fecha_relacion').not('riesgo_id', 'is', null),
    supabase.from('materializaciones_aspecto').select('id, aspecto_id, fecha, nota, registrado_por'),
  ])
  const consultas = [
    ['materializaciones_riesgo', directas],
    [tablaAspectos, aspectos],
    ['materializaciones_aspecto', delAspecto],
  ] as const
  for (const [tabla, r] of consultas) {
    if (r.error) throw new Error(`Tabla "${tabla}": ${r.error.message}`)
  }
  const porRiesgo = new Map<number, OcurrenciaRiesgo[]>()
  const agregar = (riesgo: number, o: OcurrenciaRiesgo) => porRiesgo.set(riesgo, [...(porRiesgo.get(riesgo) ?? []), o])

  // 1. Directas: registradas en el propio riesgo (se pueden borrar desde la matriz de riesgos)
  for (const m of directas.data ?? []) {
    agregar(m.riesgo_id, {
      clave: `r${m.id}`,
      fecha: m.fecha,
      nota: m.nota,
      autor: m.registrado_por,
      origen: null,
      directaId: m.id,
    })
  }
  // 2. Aspectos relacionados "porque ya se materializó"
  const riesgoDelAspecto = new Map<number, number>()
  for (const a of aspectos.data ?? []) {
    riesgoDelAspecto.set(a.id, a.riesgo_id)
    if (a.tipo_relacion === 'Materializado' && a.fecha_relacion) {
      agregar(a.riesgo_id, {
        clave: `rel${a.id}`,
        fecha: a.fecha_relacion,
        nota: '',
        autor: '',
        origen: `Aspecto ambiental N. ${a.id} · relacionado como materializado`,
        directaId: null,
      })
    }
  }
  // 3. Materializaciones de los aspectos relacionados (se borran desde la matriz de aspectos)
  for (const m of delAspecto.data ?? []) {
    const riesgo = riesgoDelAspecto.get(m.aspecto_id)
    if (riesgo === undefined) continue
    agregar(riesgo, {
      clave: `a${m.id}`,
      fecha: m.fecha,
      nota: m.nota,
      autor: m.registrado_por,
      origen: `Aspecto ambiental N. ${m.aspecto_id}`,
      directaId: null,
    })
  }
  for (const lista of porRiesgo.values()) lista.sort((a, b) => b.fecha.localeCompare(a.fecha))
  return porRiesgo
}

// Registrar que un riesgo se materializó. La base recalcula su probabilidad y su efectividad; si se
// escribe un folio nuevo, lo guarda en la columna Folio (efectividad "En Proceso").
export async function registrarMaterializacionRiesgo(riesgoId: number, fecha: string, nota: string, folio: string) {
  const { error } = await supabase
    .from('materializaciones_riesgo')
    .insert({ riesgo_id: riesgoId, fecha, nota: nota.trim(), folio: folio.trim() })
  if (error) throw new Error(error.message)
}

// "¿Cerrar acciones?": valida el cierre hoy; desde hoy la probabilidad empieza a bajar con el tiempo
export async function cerrarAccionesRiesgo(riesgoId: number) {
  const { error } = await supabase.rpc('cerrar_acciones_riesgo', { p_riesgo: riesgoId })
  if (error) throw new Error(error.message)
}

// Pendientes sin resolver de los riesgos de un proceso (solo los editores pueden leerlos)
async function leerPendientes(proceso: string): Promise<PendienteRiesgo[]> {
  const { data, error } = await supabase
    .from('pendientes_riesgo')
    .select('id, riesgo_id, motivo, creado, riesgos!inner(proceso)')
    .is('resuelto', null)
    .eq('riesgos.proceso', proceso)
    .order('riesgo_id')
    .order('creado')
  if (error) throw new Error(`Tabla "pendientes_riesgo": ${error.message}`)
  return data.map(({ id, riesgo_id, motivo, creado }) => ({ id, riesgo_id, motivo, creado }))
}

// Pendientes sin resolver de todos los procesos, con el proceso y el evento de su riesgo (solo editores)
export async function leerPendientesTodos(): Promise<PendienteConRiesgo[]> {
  const { data, error } = await supabase
    .from('pendientes_riesgo')
    .select('id, riesgo_id, motivo, creado, riesgos!inner(proceso, evento_riesgo)')
    .is('resuelto', null)
    .order('riesgo_id')
    .order('creado')
  if (error) throw new Error(`Tabla "pendientes_riesgo": ${error.message}`)
  return data.map(({ id, riesgo_id, motivo, creado, riesgos }) => {
    const r = (Array.isArray(riesgos) ? riesgos[0] : riesgos) as { proceso: string; evento_riesgo: string | null }
    return { id, riesgo_id, motivo, creado, proceso: r.proceso, evento: r.evento_riesgo ?? '' }
  })
}

export async function borrarMaterializacionRiesgo(id: number) {
  const { error } = await supabase.from('materializaciones_riesgo').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// tablaActividades: catálogo de actividades del proceso (actividad_riesgos_gc, actividad_riesgos_meps, …) o, en un
// proceso creado desde el sitio, la lista misma
export async function cargarCatalogosRiesgos(
  proceso: string,
  tablaActividades: string | string[],
  publicados: boolean,
): Promise<CatalogosRiesgos> {
  const [
    procesos,
    tiposRiesgo,
    fuentes,
    causas,
    consecuencias,
    severidad,
    probabilidad,
    mat,
    evaluacion,
    ocurrencias,
    pendientes,
  ] = await Promise.all([
    nombres('procesos_riesgos'),
    nombres('tipo'),
    Array.isArray(tablaActividades) ? tablaActividades : nombres(tablaActividades),
    nombres('causa_riesgo'),
    nombres('consecuencia_riesgo'),
    escala('severidad_riesgo'),
    escala('probabilidad_riesgo'),
    matriz('matriz_riesgo', 'severidad', 'probabilidad'),
    rangos('evaluacion_riesgos'),
    leerOcurrencias(publicados),
    // El modo lectura no tiene permiso (ni necesidad) de ver los pendientes
    publicados ? [] : leerPendientes(proceso),
  ])
  return {
    procesos,
    tiposRiesgo,
    fuentes,
    causas,
    consecuencias,
    severidad,
    probabilidad,
    matriz: mat,
    evaluacion,
    ocurrencias,
    pendientes,
  }
}
