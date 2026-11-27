import type { Riesgo } from '../types/riesgos'

// Reglas de las acciones de un riesgo (las mismas que en la base de datos, migración 20261127010000)

// Folio con valor (no vacío ni "NA")
export const folioValido = (folio: string) => folio.trim() !== '' && folio.trim().toUpperCase() !== 'NA'

// Cerradas: se validó el cierre y no ha vuelto a ocurrir después
export const accionesCerradas = (r: Pick<Riesgo, 'acciones_cerradas' | 'fecha_ocurrencia'>) =>
  r.acciones_cerradas !== null && (r.fecha_ocurrencia === null || r.fecha_ocurrencia <= r.acciones_cerradas)

// "¿Cerrar acciones?" se ofrece si hay folio y las acciones no están cerradas
export const puedeCerrarAcciones = (r: Pick<Riesgo, 'folio' | 'acciones_cerradas' | 'fecha_ocurrencia'>) =>
  folioValido(r.folio) && !accionesCerradas(r)
