import { aspectosDelArea, riesgosDelArea } from './aspectos'
import { escala, matriz, nombres, rangos } from './catalogos'
import { tablaRegistros } from './registros'
import { CAMPO_COMENTARIOS } from '../utils/comentarios'
import { supabase } from './supabase'
import type {
  CatalogosOportunidades,
  CatalogosOportunidadesProceso,
  Oportunidad,
  OportunidadInput,
} from '../types/oportunidades'

const COLUMNAS =
  'id, enfoque, proceso, fecha_incorporacion, antecedentes, origen, riesgo_id, aspecto_id, oportunidad, beneficios, impacto, tiempo, folio, vigencia'

// Oportunidades de un solo proceso (el nombre del proceso en la matriz de riesgos: "TI", "MASH", …)
export const tablaOportunidades = (proceso: string) =>
  tablaRegistros<Oportunidad, OportunidadInput>('oportunidades', COLUMNAS, { proceso }, [CAMPO_COMENTARIOS])

// Todas las oportunidades (de todos los procesos) para la Información Visual
export async function listarTodasOportunidades(publicados: boolean): Promise<Oportunidad[]> {
  const origen = publicados ? 'oportunidades_publicados' : 'oportunidades'
  const { data, error } = await supabase.from(origen).select(COLUMNAS).order('id')
  if (error) throw new Error(`Tabla "${origen}": ${error.message}`)
  return data as unknown as Oportunidad[]
}

export async function cargarCatalogosOportunidades(): Promise<CatalogosOportunidades> {
  const [enfoques, origenes, impacto, tiempo, mat, evaluacion] = await Promise.all([
    nombres('tipo'),
    nombres('origen_eo'),
    escala('impacto_eo'),
    escala('tiempo_eo'),
    matriz('matriz_eo', 'impacto', 'tiempo'),
    rangos('evaluacion_oportunidades'),
  ])
  return { enfoques, origenes, impacto, tiempo, matriz: mat, evaluacion }
}

// Dashboard de un proceso: también los riesgos de su matriz de riesgos y los aspectos de su área
// (areaAspectos null: el proceso no tiene matriz de aspectos). El editor ve su borrador; lectura, lo publicado.
export async function cargarCatalogosOportunidadesProceso(
  proceso: string,
  areaAspectos: string | null,
  publicados: boolean,
): Promise<CatalogosOportunidadesProceso> {
  const [base, riesgos, aspectos] = await Promise.all([
    cargarCatalogosOportunidades(),
    riesgosDelArea(proceso, publicados),
    areaAspectos ? aspectosDelArea(areaAspectos, publicados) : [],
  ])
  return { ...base, riesgos, aspectos }
}
