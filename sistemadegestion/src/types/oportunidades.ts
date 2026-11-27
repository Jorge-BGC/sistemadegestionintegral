import type { RiesgoRelacionable } from './aspectos'
import type { Escala, Rango } from './registros'

export type Oportunidad = {
  id: number
  enfoque: string
  proceso: string
  fecha_incorporacion: string | null
  antecedentes: string
  origen: string
  oportunidad: string
  beneficios: string[]
  impacto: number
  tiempo: number
  folio: string
  // Un año después de fecha_incorporacion (la pone la base de datos)
  vigencia: string | null
  // Riesgo y/o aspecto ambiental del mismo proceso con que se relaciona (opcionales; no los modifica)
  riesgo_id: number | null
  aspecto_id: number | null
}

// vigencia no se envía: la calcula la base de datos
export type OportunidadInput = Omit<Oportunidad, 'id' | 'vigencia'>

// Aspecto ambiental que se puede relacionar con una oportunidad
export type AspectoRelacionable = {
  id: number
  aspecto: string
  actividad_principal: string
  actividad_sub: string
}

export type CatalogosOportunidades = {
  enfoques: string[]
  origenes: string[]
  impacto: Escala[]
  tiempo: Escala[]
  matriz: Map<string, number>
  evaluacion: Rango[]
}

// Del dashboard de un proceso: además, lo que se puede relacionar
export type CatalogosOportunidadesProceso = CatalogosOportunidades & {
  riesgos: RiesgoRelacionable[]
  aspectos: AspectoRelacionable[]
}

// Valores del formulario tal como se escriben (beneficios separados por comas, I y T como texto)
export type BorradorOportunidad = {
  enfoque: string
  proceso: string
  fecha_incorporacion: string
  antecedentes: string
  origen: string
  riesgo_id: string // '' = sin riesgo relacionado
  aspecto_id: string // '' = sin aspecto relacionado
  oportunidad: string
  beneficios: string
  impacto: string
  tiempo: string
  folio: string
}
