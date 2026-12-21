import { supabase } from './supabase'
import { escala, matriz, rangos } from './catalogos'
import { datosAEnviar } from '../utils/criterios'
import { PARAMETROS_INICIALES } from '../types/criterios'
import type {
  BorradorCriterios,
  CambioCriterio,
  DatosCriterios,
  DefinicionCriterios,
  Parametros,
  ResumenCriterios,
} from '../types/criterios'

// Criterios de evaluación: lectura pública; los cambios solo por la función guardar_criterios de la base,
// que valida la sección completa y exige ser editor (nunca se escribe directo en las tablas de fórmulas)

export async function leerParametros(): Promise<Parametros> {
  const { data, error } = await supabase.from('parametros_formulas').select('frec_meses').eq('id', 1).maybeSingle()
  if (error) throw new Error(`Tabla "parametros_formulas": ${error.message}`)
  return (data as Parametros | null) ?? PARAMETROS_INICIALES
}

// Para los textos de explicación de las matrices: si no se puede leer, los valores de siempre, sin bloquear
export const parametrosOIniciales = () => leerParametros().catch(() => PARAMETROS_INICIALES)

export async function cargarCriterios(def: DefinicionCriterios): Promise<DatosCriterios> {
  const [y, x] = def.matriz.ejeYPrimero ? [def.ejeY, def.ejeX] : [def.ejeX, def.ejeY]
  const [ejeY, ejeX, mat, rs, parametros] = await Promise.all([
    escala(def.ejeY.tabla),
    escala(def.ejeX.tabla),
    matriz(def.matriz.tabla, y.columna, x.columna),
    rangos(def.tablaRangos),
    def.automatico === 'frecuencia' ? leerParametros() : PARAMETROS_INICIALES,
  ])
  return { ejeY, ejeX, matriz: mat, rangos: rs, parametros }
}

// Últimos cambios de criterios de la sección (solo editores pueden leer el historial)
export async function leerHistorialCriterios(criterios: string[], limite = 12): Promise<CambioCriterio[]> {
  const { data, error } = await supabase
    .from('historial_criterios')
    .select('id, criterio, usuario, fecha, antes')
    .in('criterio', criterios)
    .order('fecha', { ascending: false })
    .limit(limite)
  if (error) throw new Error(`Historial de criterios: ${error.message}`)
  return data as CambioCriterio[]
}

// aplicar = false: solo valida y dice qué va a pasar (nada se escribe). aplicar = true: guarda todo junto.
export async function guardarCriterios(
  def: DefinicionCriterios,
  borrador: BorradorCriterios,
  aplicar: boolean,
): Promise<ResumenCriterios> {
  const { data, error } = await supabase.rpc('guardar_criterios', {
    p_clave: def.clave,
    p: datosAEnviar(def, borrador),
    p_aplicar: aplicar,
  })
  if (error) throw new Error(error.message)
  return data as ResumenCriterios
}
