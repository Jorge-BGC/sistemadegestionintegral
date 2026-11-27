import type { Nivel, Rango } from '../types/registros'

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
  return { valor, descripcion: rango?.descripcion ?? 'Sin rango definido' }
}

// Nombre del nivel (lo que va antes de ":") sin espacios ni acentos, para su color:
// "Extremo: Es necesario…" → "extremo", "No significativo: …" → "nosignificativo"
export function claseNivel(descripcion: string) {
  const nombre = descripcion.split(':')[0].trim().toLowerCase()
  return nombre.normalize('NFD').replace(/[^a-z]/g, '')
}
