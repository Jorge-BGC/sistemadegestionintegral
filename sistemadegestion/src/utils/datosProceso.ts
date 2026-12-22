import type { ActividadCatalogo } from '../types/aspectos'

// Texto de las ventanas de datos de un proceso o un área creada ↔ listas que guarda la base

// Una entrada por renglón, sin renglones vacíos
export const renglones = (texto: string) =>
  texto
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean)

// Actividades de un área: un renglón por actividad principal y, debajo, sus subactividades empezando con guion
//   Recepción de materiales
//   - Descarga
//   - Almacenaje
export function actividadesDeTexto(texto: string): { lista: ActividadCatalogo[]; error: string | null } {
  const lista: ActividadCatalogo[] = []
  let principal: string | null = null
  let conSub = true
  for (const r of renglones(texto)) {
    const sub = /^[-–•*]\s*(.*)$/.exec(r)
    if (sub) {
      if (!principal) return { lista, error: `«${sub[1]}» no tiene actividad principal: escribe arriba la actividad sin guion.` }
      if (sub[1].trim()) lista.push({ principal, sub: sub[1].trim() })
      conSub = true
    } else {
      if (!conSub) return { lista, error: `«${principal}» no tiene subactividades: escríbelas debajo empezando con guion.` }
      principal = r
      conSub = false
    }
  }
  if (!conSub) return { lista, error: `«${principal}» no tiene subactividades: escríbelas debajo empezando con guion.` }
  return { lista, error: null }
}

export function textoDeActividades(lista: ActividadCatalogo[]) {
  const grupos = new Map<string, string[]>()
  for (const a of lista) grupos.set(a.principal, [...(grupos.get(a.principal) ?? []), a.sub])
  return [...grupos].map(([p, subs]) => [p, ...subs.map((s) => `- ${s}`)].join('\n')).join('\n')
}
