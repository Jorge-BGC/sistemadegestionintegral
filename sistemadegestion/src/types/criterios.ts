import type { Escala, Rango } from './registros'

// Criterios de evaluación editables (migraciones 20261202000000 y 20261202010000)

// Parámetros generales de los cálculos automáticos (tabla parametros_formulas, una sola fila).
// Las reglas por nivel viven en su escala: probabilidad_riesgo.meses y frecuencia_aia.hasta.
export type Parametros = {
  // Frecuencia de aspectos: cuenta las materializaciones de los últimos frec_meses meses
  frec_meses: number
}

export const PARAMETROS_INICIALES: Parametros = { frec_meses: 12 }

// Sección con criterios propios (la clave que entiende guardar_criterios)
export type ClaveCriterios = 'riesgos' | 'oportunidades' | 'aspectos'

export type EjeCriterios = {
  titulo: string
  // Tabla de la escala
  tabla: string
  // Columna del eje en la matriz y en los registros
  columna: string
}

export type DefinicionCriterios = {
  clave: ClaveCriterios
  // Tabla de sus registros (para el resaltado de cambios): 'riesgos', 'oportunidades', 'aspectos_ambientales'
  tablaRegistros: string
  // "Matriz de Riesgos": dónde aplican estos criterios
  seccion: string
  // Qué resulta del cruce: "Nivel de riesgo", "Viabilidad", "Significancia"
  resultado: string
  // Título de la sección de niveles: "Niveles de riesgo", "Niveles de viabilidad"
  tituloNiveles: string
  // Indicador principal de la Información Visual que suma los niveles destacados ("Requieren atención")
  indicador: string
  // Eje vertical (filas, de mayor a menor) y horizontal (columnas, de menor a mayor)
  ejeY: EjeCriterios
  ejeX: EjeCriterios
  // Tabla de la matriz; ejeYPrimero: la clave de celda en la base es "y-x" (si no, "x-y")
  matriz: { tabla: string; ejeYPrimero: boolean }
  tablaRangos: string
  // Cálculo automático del eje X (probabilidad de riesgos o frecuencia de aspectos)
  automatico?: 'probabilidad' | 'frecuencia'
}

export type DatosCriterios = {
  ejeY: Escala[]
  ejeX: Escala[]
  matriz: Map<string, number>
  // Ordenados de menor a mayor valor
  rangos: Rango[]
  parametros: Parametros
}

// ── Borrador de la pantalla (todo como texto, tal como se escribe)

// Un nivel de una escala. id estable mientras se edita (la matriz guarda sus celdas por id, así que
// insertar o quitar niveles no revuelve los valores ya escritos)
export type NivelEscalaBorrador = {
  id: string
  // Número del nivel guardado del que viene, o null si es nuevo
  origen: number | null
  nombre: string
  descripcion: string
  // Regla automática: meses (probabilidad) o tope de materializaciones (frecuencia); '' si no aplica
  regla: string
}

// Un nivel de resultado (Extremo, Prioritaria, Significativo…)
export type NivelResultadoBorrador = {
  id: string
  nombre: string
  texto: string
  // Dónde termina (el último siempre termina en el máximo)
  max: string
  color: string
  destacado: boolean
}

export type BorradorCriterios = {
  // De menor a mayor número
  ejeY: NivelEscalaBorrador[]
  ejeX: NivelEscalaBorrador[]
  // Valor de cada celda por "idY|idX"
  celdas: Record<string, string>
  // De menor a mayor valor
  niveles: NivelResultadoBorrador[]
  frecMeses: string
}

// Respuesta de guardar_criterios: si algo cambia y qué va a pasar (para la confirmación)
export type ResumenCriterios = {
  cambio: boolean
  avisos: string[]
}

export type CambioCriterio = {
  id: number
  criterio: string
  usuario: string | null
  fecha: string
  // Cómo estaba antes del cambio (para «Volver a como estaba»); undefined si no se leyó
  antes?: unknown
}
