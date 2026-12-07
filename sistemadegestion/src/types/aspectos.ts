import type { Parametros } from './criterios'
import type { Escala, OpcionConTipo, Rango } from './registros'

export type AspectoAmbiental = {
  id: number
  proceso: string
  actividad_principal: string
  actividad_sub: string
  estado_proceso: string | null
  aspecto: string
  real_potencial: string | null
  impacto: string
  tipo_impacto: string | null
  frecuencia: number
  severidad: number
  controles: string[]
  folio: string
  efectividad: string | null
  // Riesgo de la matriz del área con el que se relaciona la actividad (opcional)
  riesgo_id: number | null
  // Cómo se relaciona: "Preventiva" (no cambia la P del riesgo) o "Materializado" (cuenta como ocurrencia)
  tipo_relacion: string | null
  // Fecha en que quedó relacionado como materializado (la pone la base de datos)
  fecha_relacion: string | null
}

// fecha_relacion no se envía: la calcula la base de datos
export type AspectoAmbientalInput = Omit<AspectoAmbiental, 'id' | 'fecha_relacion'>

export type CatalogosAspectos = {
  procesos: string[]
  actividades: ActividadCatalogo[]
  // Riesgos que se pueden relacionar (los de la matriz de riesgos del área)
  riesgos: RiesgoRelacionable[]
  // Materializaciones por aspecto (las más recientes primero)
  materializaciones: Map<number, Materializacion[]>
  aspectos: OpcionConTipo[]
  impactos: OpcionConTipo[]
  frecuencia: Escala[]
  severidad: Escala[]
  matriz: Map<string, number>
  evaluacion: Rango[]
  // Ventana y cortes de la frecuencia automática (para su explicación)
  parametros: Parametros
}

// Valores del formulario tal como se escriben (controles separados por comas, F y S como texto)
export type BorradorAspecto = {
  // Número del aspecto que se edita ('' si es nuevo). Solo se lee; no se envía al guardar
  id: string
  proceso: string
  actividad_principal: string
  actividad_sub: string
  riesgo_id: string
  tipo_relacion: string
  estado_proceso: string
  aspecto: string
  real_potencial: string
  impacto: string
  tipo_impacto: string
  frecuencia: string
  severidad: string
  controles: string
  folio: string
  efectividad: string
}

// Fila de actividad_aia_meps (y futuras actividad_aia_*)
export type ActividadCatalogo = {
  principal: string
  sub: string
}

export type RiesgoRelacionable = {
  id: number
  evento_riesgo: string
}

// Registro de que un aspecto se materializó (tabla materializaciones_aspecto)
export type Materializacion = {
  id: number
  aspecto_id: number
  fecha: string // aaaa-mm-dd
  nota: string
  registrado_por: string
}
