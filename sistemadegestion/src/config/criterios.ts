import type { ClaveCriterios, DefinicionCriterios } from '../types/criterios'
import type { Escala } from '../types/registros'

// Criterios de evaluación de cada sección: qué escalas se cruzan, en qué matriz y con qué niveles.
// Las columnas y tablas son las mismas que conoce guardar_criterios en la base (criterios_def).

export const CRITERIOS: Record<ClaveCriterios, DefinicionCriterios> = {
  riesgos: {
    clave: 'riesgos',
    tablaRegistros: 'riesgos',
    seccion: 'Matriz de Riesgos',
    resultado: 'Nivel de riesgo',
    tituloNiveles: 'Niveles de riesgo',
    indicador: 'Requieren atención',
    ejeY: { titulo: 'Severidad', tabla: 'severidad_riesgo', columna: 'severidad' },
    ejeX: { titulo: 'Probabilidad', tabla: 'probabilidad_riesgo', columna: 'probabilidad' },
    matriz: { tabla: 'matriz_riesgo', ejeYPrimero: true },
    tablaRangos: 'evaluacion_riesgos',
    automatico: 'probabilidad',
  },
  oportunidades: {
    clave: 'oportunidades',
    tablaRegistros: 'oportunidades',
    seccion: 'Evaluación de Oportunidades',
    resultado: 'Viabilidad',
    tituloNiveles: 'Niveles de viabilidad',
    indicador: 'Conviene abordar',
    ejeY: { titulo: 'Impacto', tabla: 'impacto_eo', columna: 'impacto' },
    ejeX: { titulo: 'Tiempo de implementación', tabla: 'tiempo_eo', columna: 'tiempo' },
    matriz: { tabla: 'matriz_eo', ejeYPrimero: true },
    tablaRangos: 'evaluacion_oportunidades',
  },
  aspectos: {
    clave: 'aspectos',
    tablaRegistros: 'aspectos_ambientales',
    seccion: 'Matriz de Aspectos e Impactos Ambientales',
    resultado: 'Significancia',
    tituloNiveles: 'Niveles de significancia',
    indicador: 'Significativos',
    ejeY: { titulo: 'Severidad', tabla: 'severidad_aia', columna: 'severidad' },
    ejeX: { titulo: 'Frecuencia', tabla: 'frecuencia_aia', columna: 'frecuencia' },
    // En la base la matriz va frecuencia-severidad
    matriz: { tabla: 'matriz_aia', ejeYPrimero: false },
    tablaRangos: 'evaluacion_aia',
    automatico: 'frecuencia',
  },
}

// Colores que se pueden elegir para un nivel: los oficiales de las matrices y algunos más, todos claros o
// medios para que el número (siempre oscuro) se lea encima
export const PALETA_NIVELES: { color: string; nombre: string }[] = [
  { color: '#ff0000', nombre: 'Rojo' },
  { color: '#e36c0a', nombre: 'Naranja' },
  { color: '#fac090', nombre: 'Durazno' },
  { color: '#fbdcc8', nombre: 'Rosa claro' },
  { color: '#ffff00', nombre: 'Amarillo' },
  { color: '#fff2a8', nombre: 'Amarillo claro' },
  { color: '#00b050', nombre: 'Verde' },
  { color: '#00ff00', nombre: 'Verde brillante' },
  { color: '#b7f7b7', nombre: 'Verde claro' },
  { color: '#9dc3e6', nombre: 'Azul claro' },
  { color: '#d9d9d9', nombre: 'Gris' },
  { color: '#ffffff', nombre: 'Blanco' },
]

// Nombres de los registros del historial de una sección
export function criteriosDe(def: DefinicionCriterios) {
  return [
    `matriz:${def.clave}`,
    `rangos:${def.clave}`,
    `escala:${def.ejeY.tabla}`,
    `escala:${def.ejeX.tabla}`,
    ...(def.automatico === 'frecuencia' ? ['parametros'] : []),
    `resaltado:${def.tablaRegistros}`,
  ]
}

// "matriz:riesgos" → "Matriz de cálculo", "escala:severidad_riesgo" → "Escala de Severidad"
export function nombreCriterio(def: DefinicionCriterios, criterio: string) {
  if (criterio.startsWith('matriz:')) return 'Matriz de cálculo'
  if (criterio.startsWith('rangos:')) return def.tituloNiveles
  if (criterio === `escala:${def.ejeY.tabla}`) return `Escala de ${def.ejeY.titulo}`
  if (criterio === `escala:${def.ejeX.tabla}`) return `Escala de ${def.ejeX.titulo}`
  if (criterio === 'parametros') return 'Periodo de la frecuencia automática'
  if (criterio.startsWith('resaltado:')) return 'Resaltado de cambios'
  return criterio
}

// 1 → "1 mes", 6 → "6 meses", 12 → "1 año", 18 → "18 meses", 24 → "2 años"
export function textoMeses(n: number) {
  if (n % 12 === 0) return n === 12 ? '1 año' : `${n / 12} años`
  return n === 1 ? '1 mes' : `${n} meses`
}

// "1 a 3", o "1" si el tramo es de un solo valor
const tramo = (desde: number, hasta: number) => (desde === hasta ? `${desde}` : `${desde} a ${hasta}`)

// "4: Probable" → "Probable"
export const nombreEscala = (e: Escala) => e.valor.split(':').slice(1).join(':').trim()

// "a, b y c"
const enLista = (partes: string[]) => partes.join(', ').replace(/, ([^,]*)$/, ' y $1')

// Explicación de la probabilidad automática de riesgos con la escala vigente:
// "5 hasta 1 mes, 4 hasta 3 meses, 3 hasta 6 meses, 2 hasta 1 año y 1 después"
export function reglaProbabilidad(escala: Escala[]) {
  const conMeses = [...escala].filter((e) => e.meses != null).sort((a, b) => b.numero - a.numero)
  const masBaja = escala[0]
  if (!conMeses.length || !masBaja) return 'según el tiempo desde el cierre de acciones'
  return enLista([...conMeses.map((e) => `${e.numero} hasta ${textoMeses(e.meses!)}`), `${masBaja.numero} después`])
}

// Explicación de la frecuencia automática de aspectos con la escala y el periodo vigentes
export function reglaFrecuencia(escala: Escala[], frecMeses: number) {
  let desde = 0
  const partes = escala.map((e) => {
    const nombre = nombreEscala(e)
    if (e.hasta == null) return `${desde} o más → ${nombre}`
    const texto = e.hasta === 0 ? 'ninguna' : tramo(desde, e.hasta)
    desde = e.hasta + 1
    return `${texto} → ${nombre}`
  })
  return `Se calcula con las materializaciones de los últimos ${textoMeses(frecMeses)}: ${enLista(partes)}`
}
