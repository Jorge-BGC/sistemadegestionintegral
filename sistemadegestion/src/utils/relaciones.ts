import type { AspectoRelacionable } from '../types/oportunidades'

// Texto de un aspecto relacionable: "Consumo de agua · Producción: Lavado de reactores"
export const textoAspecto = (a: AspectoRelacionable) =>
  [a.aspecto, [a.actividad_principal, a.actividad_sub].filter(Boolean).join(': ')].filter(Boolean).join(' · ')
