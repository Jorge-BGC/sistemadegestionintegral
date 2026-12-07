import type { NivelGrafica } from '../types/graficas'
import type { Nivel, Rango } from '../types/registros'

// Color de un valor sin nivel (fuera de todos los rangos)
export const COLOR_SIN_NIVEL = '#d9d9d9'

// Cruza dos valores de escala en la matriz y busca el rango donde cae el resultado
export function calcularNivel(
  matriz: Map<string, number>,
  rangos: Rango[],
  eje1: number | null,
  eje2: number | null,
): Nivel | null {
  if (!eje1 || !eje2) return null
  const valor = matriz.get(`${eje1}-${eje2}`)
  if (valor === undefined) return null
  const rango = rangos.find((r) => valor >= r.min && valor <= r.max)
  return { valor, descripcion: rango?.descripcion ?? 'Sin rango definido', color: rango?.color ?? COLOR_SIN_NIVEL }
}

// "Extremo: Es necesario…" → "Extremo"
export const nombreNivel = (descripcion: string) => descripcion.split(':')[0].trim()

// Clave del nivel (su nombre sin espacios ni acentos), para contarlo en las gráficas:
// "Extremo: Es necesario…" → "extremo", "No significativo: …" → "nosignificativo"
export function claseNivel(descripcion: string) {
  return nombreNivel(descripcion)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')
}

// Niveles de una sección para las gráficas, en orden de importancia: por valor de menor a mayor, o al revés
// cuando el valor más alto es el más importante (aspectos ambientales)
export function nivelesGrafica(rangos: Rango[], mayorPrimero = false): NivelGrafica[] {
  const orden = [...rangos].sort((a, b) => (mayorPrimero ? b.min - a.min : a.min - b.min))
  return orden.map((r) => ({
    clave: claseNivel(r.descripcion),
    etiqueta: nombreNivel(r.descripcion),
    color: r.color,
    destacado: r.destacado,
  }))
}

// Niveles que cuentan para el indicador principal y cuántos registros suman
export function destacados(niveles: NivelGrafica[], conteo: Record<string, number>) {
  const lista = niveles.filter((n) => n.destacado)
  return {
    total: lista.reduce((t, n) => t + (conteo[n.clave] ?? 0), 0),
    // "Extremo y Alto", "Prioritaria, Destacada y Adecuada"
    nombres: lista
      .map((n) => n.etiqueta)
      .join(', ')
      .replace(/, ([^,]*)$/, ' y $1'),
    color: lista[0]?.color,
  }
}
