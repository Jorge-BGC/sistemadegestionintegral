import { escala, matriz, nombres, nombresConTipo, rangos } from './catalogos'
import { parametrosOIniciales } from './criterios'
import { tablaRegistros } from './registros'
import { CAMPO_COMENTARIOS } from '../utils/comentarios'
import { supabase } from './supabase'
import type {
  ActividadCatalogo,
  AspectoAmbiental,
  AspectoAmbientalInput,
  CatalogosAspectos,
  Materializacion,
  RiesgoRelacionable,
} from '../types/aspectos'
import type { AspectoRelacionable } from '../types/oportunidades'

const COLUMNAS =
  'id, proceso, actividad_principal, actividad_sub, estado_proceso, aspecto, real_potencial, impacto, tipo_impacto, frecuencia, severidad, controles, folio, efectividad, riesgo_id, tipo_relacion, fecha_relacion'

// Tablas propias de cada área de la matriz de aspectos
export type AreaAspectos = {
  clave: string // columna "area" de aspectos_ambientales: 'meps', 'gch', …
  // De dónde sale la columna Proceso:
  //   tabla:    lista para elegir (procesos_aia_meps)
  //   fijo:     ya viene puesto y no se cambia ("Gestión de Calidad")
  //   opciones: interruptor entre pocos valores; el primero viene elegido
  //   lista:    lista para elegir con los valores de un área creada desde el sitio
  procesos: { tabla: string } | { fijo: string } | { opciones: string[] } | { lista: string[] }
  // Tabla del catálogo (actividad_aia_meps) o, en un área creada desde el sitio, el catálogo mismo
  actividades: string | ActividadCatalogo[]
  // Proceso en la matriz de riesgos ("Manufactura EPS"); null si el área no tiene matriz de riesgos
  // (entonces no se ofrece "Relacionar riesgo")
  procesoRiesgos: string | null
}

// Aspectos de una sola área
export const tablaAspectos = (area: AreaAspectos) =>
  tablaRegistros<AspectoAmbiental, AspectoAmbientalInput>('aspectos_ambientales', COLUMNAS, { area: area.clave }, [CAMPO_COMENTARIOS])

async function actividades(tabla: string | ActividadCatalogo[]): Promise<ActividadCatalogo[]> {
  if (Array.isArray(tabla))
    return [...tabla].sort((a, b) => a.principal.localeCompare(b.principal, 'es') || a.sub.localeCompare(b.sub, 'es'))
  const { data, error } = await supabase.from(tabla).select('principal, sub').order('principal').order('sub')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
}

// Riesgos del área que se pueden relacionar. El editor ve su borrador; el modo lectura, lo publicado.
// También los usa la Evaluación de Oportunidades.
export async function riesgosDelArea(proceso: string, publicados: boolean): Promise<RiesgoRelacionable[]> {
  const tabla = publicados ? 'riesgos_publicados' : 'riesgos'
  const { data, error } = await supabase.from(tabla).select('id, evento_riesgo').eq('proceso', proceso).order('id')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
}

// Aspectos de un área, para relacionarlos con una oportunidad. Editor: borrador; lectura: lo publicado.
export async function aspectosDelArea(area: string, publicados: boolean): Promise<AspectoRelacionable[]> {
  const tabla = publicados ? 'aspectos_ambientales_publicados' : 'aspectos_ambientales'
  const { data, error } = await supabase
    .from(tabla)
    .select('id, aspecto, actividad_principal, actividad_sub')
    .eq('area', area)
    .order('id')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
}

// Materializaciones de todos los aspectos, agrupadas por aspecto (las más recientes primero)
async function leerMaterializaciones() {
  const { data, error } = await supabase
    .from('materializaciones_aspecto')
    .select('id, aspecto_id, fecha, nota, registrado_por')
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw new Error(`Tabla "materializaciones_aspecto": ${error.message}`)
  const porAspecto = new Map<number, Materializacion[]>()
  for (const m of data as Materializacion[]) porAspecto.set(m.aspecto_id, [...(porAspecto.get(m.aspecto_id) ?? []), m])
  return porAspecto
}

// Registrar que un aspecto se materializó. La base recalcula su frecuencia (F) sola.
export async function registrarMaterializacion(aspectoId: number, fecha: string, nota: string) {
  const { error } = await supabase
    .from('materializaciones_aspecto')
    .insert({ aspecto_id: aspectoId, fecha, nota: nota.trim() })
  if (error) throw new Error(error.message)
}

export async function borrarMaterializacion(id: number) {
  const { error } = await supabase.from('materializaciones_aspecto').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// Valores posibles de Proceso según cómo los define el área
function procesosDelArea({ procesos }: AreaAspectos) {
  if ('fijo' in procesos) return [procesos.fijo]
  if ('opciones' in procesos) return procesos.opciones
  if ('lista' in procesos) return procesos.lista
  return nombres(procesos.tabla)
}

export async function cargarCatalogosAspectos(area: AreaAspectos, publicados: boolean): Promise<CatalogosAspectos> {
  const [
    procesos,
    acts,
    riesgos,
    materializaciones,
    aspectos,
    impactos,
    frecuencia,
    severidad,
    mat,
    evaluacion,
    parametros,
  ] = await Promise.all([
    procesosDelArea(area),
    actividades(area.actividades),
    area.procesoRiesgos ? riesgosDelArea(area.procesoRiesgos, publicados) : [],
    leerMaterializaciones(),
    nombresConTipo('aspecto_aia'),
    nombresConTipo('impacto_aia'),
    escala('frecuencia_aia'),
    escala('severidad_aia'),
    matriz('matriz_aia', 'frecuencia', 'severidad'),
    rangos('evaluacion_aia'),
    parametrosOIniciales(),
  ])
  return {
    procesos,
    actividades: acts,
    riesgos,
    materializaciones,
    aspectos,
    impactos,
    frecuencia,
    severidad,
    matriz: mat,
    evaluacion,
    parametros,
  }
}

// Todos los aspectos (de todas las áreas) para la Información Visual
export type AspectoConArea = AspectoAmbiental & { area: string }

export async function listarTodosAspectos(publicados: boolean): Promise<AspectoConArea[]> {
  const tabla = publicados ? 'aspectos_ambientales_publicados' : 'aspectos_ambientales'
  const { data, error } = await supabase.from(tabla).select(`${COLUMNAS}, area`).order('id')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data as unknown as AspectoConArea[]
}

// Matriz F×S y rangos de significancia, para calcular el nivel de cada aspecto
export async function cargarDatosVisualesAspectos() {
  const [mat, evaluacion] = await Promise.all([
    matriz('matriz_aia', 'frecuencia', 'severidad'),
    rangos('evaluacion_aia'),
  ])
  return { matriz: mat, evaluacion }
}
