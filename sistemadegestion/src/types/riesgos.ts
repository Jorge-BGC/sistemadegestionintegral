import type { Escala, Rango } from './registros'

export type Riesgo = {
  id: number
  proceso: string
  fecha_incorporacion: string | null
  tipo_riesgo: string
  fuente_actividad: string
  evento_riesgo: string
  causa: string
  consecuencia_impacto: string
  controles: string[]
  severidad: number
  probabilidad: number
  folio: string
  efectividad: string | null
  // Última ocurrencia (de cualquier fuente). Con fecha, la probabilidad la calcula la base de datos:
  // 5 mientras las acciones estén abiertas y, ya cerradas, baja sola con el tiempo; sin fecha es manual.
  fecha_ocurrencia: string | null
  // Día en que se validó el cierre de las acciones ("¿Cerrar acciones?"); la pone la base de datos
  acciones_cerradas: string | null
}

// acciones_cerradas no se envía al guardar la fila: solo cambia con "¿Cerrar acciones?"
export type RiesgoInput = Omit<Riesgo, 'id' | 'acciones_cerradas'>

// "Actualizar las Acciones y el Folio del Riesgo N. x" (solo editores). Se resuelve al cambiar el folio.
export type PendienteRiesgo = {
  id: number
  riesgo_id: number
  motivo: string
  creado: string
}

// Pendiente con el proceso y el evento de su riesgo (pantalla de pendientes de todos los procesos)
export type PendienteConRiesgo = PendienteRiesgo & { proceso: string; evento: string }

export type CatalogosRiesgos = {
  procesos: string[]
  tiposRiesgo: string[]
  fuentes: string[]
  causas: string[]
  consecuencias: string[]
  severidad: Escala[]
  probabilidad: Escala[]
  matriz: Map<string, number>
  evaluacion: Rango[]
  // Ocurrencias por riesgo (las más recientes primero): alimentan la columna Recurrencia
  ocurrencias: Map<number, OcurrenciaRiesgo[]>
  // Pendientes sin resolver de los riesgos del proceso (vacío en modo lectura)
  pendientes: PendienteRiesgo[]
}

// Valores del formulario tal como se escriben (controles separados por comas, S y P como texto)
export type BorradorRiesgo = {
  proceso: string
  fecha_incorporacion: string
  tipo_riesgo: string
  fuente_actividad: string
  evento_riesgo: string
  causa: string
  consecuencia_impacto: string
  controles: string
  severidad: string
  probabilidad: string
  folio: string
  efectividad: string
  fecha_ocurrencia: string
  acciones_cerradas: string // solo para mostrar; no se envía
}

// Una ocurrencia del riesgo, para la columna Recurrencia. Puede venir de:
//   - una materialización registrada directamente en el riesgo (directaId: se puede borrar desde aquí)
//   - una materialización de un aspecto ambiental relacionado con el riesgo
//   - un aspecto relacionado "porque ya se materializó"
export type OcurrenciaRiesgo = {
  clave: string
  fecha: string // aaaa-mm-dd
  nota: string
  autor: string
  // null si es directa; si no, de qué aspecto viene
  origen: string | null
  directaId: number | null
}
