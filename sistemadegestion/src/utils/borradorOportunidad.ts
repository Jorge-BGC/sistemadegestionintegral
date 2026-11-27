import { aLista, deLista } from './lista'
import type { BorradorOportunidad, Oportunidad, OportunidadInput } from '../types/oportunidades'

export function borradorOportunidadVacio(): BorradorOportunidad {
  return {
    enfoque: '',
    proceso: '',
    fecha_incorporacion: '',
    antecedentes: '',
    origen: '',
    riesgo_id: '',
    aspecto_id: '',
    oportunidad: '',
    beneficios: '',
    impacto: '',
    tiempo: '',
    folio: 'NA',
  }
}

export function aBorradorOportunidad(o: Oportunidad): BorradorOportunidad {
  return {
    enfoque: o.enfoque,
    proceso: o.proceso,
    fecha_incorporacion: o.fecha_incorporacion ?? '',
    antecedentes: o.antecedentes,
    origen: o.origen,
    riesgo_id: o.riesgo_id === null ? '' : String(o.riesgo_id),
    aspecto_id: o.aspecto_id === null ? '' : String(o.aspecto_id),
    oportunidad: o.oportunidad,
    beneficios: deLista(o.beneficios),
    impacto: String(o.impacto),
    tiempo: String(o.tiempo),
    folio: o.folio,
  }
}

export function aDatosOportunidad(b: BorradorOportunidad): OportunidadInput {
  return {
    enfoque: b.enfoque,
    proceso: b.proceso,
    fecha_incorporacion: b.fecha_incorporacion || null,
    antecedentes: b.antecedentes.trim(),
    origen: b.origen.trim(),
    riesgo_id: b.riesgo_id ? Number(b.riesgo_id) : null,
    aspecto_id: b.aspecto_id ? Number(b.aspecto_id) : null,
    oportunidad: b.oportunidad.trim(),
    beneficios: aLista(b.beneficios),
    impacto: Number(b.impacto),
    tiempo: Number(b.tiempo),
    folio: b.folio.trim() || 'NA',
  }
}

export function faltantesOportunidad(b: BorradorOportunidad) {
  const requeridos: [keyof BorradorOportunidad, string][] = [
    ['enfoque', 'Enfoque'],
    ['oportunidad', '¿Cuál es la Oportunidad?'],
    ['impacto', 'I'],
    ['tiempo', 'T'],
  ]
  return requeridos.filter(([campo]) => !b[campo].trim()).map(([, nombre]) => nombre)
}
