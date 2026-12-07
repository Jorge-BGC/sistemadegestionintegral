import { supabase } from './supabase'
import { COLOR_SIN_NIVEL, nombreNivel } from '../utils/nivel'
import type { Escala, OpcionConTipo, Rango } from '../types/registros'

// Lectores genéricos de catálogos; cada módulo decide qué tablas usa

export async function nombres(tabla: string) {
  const { data, error } = await supabase.from(tabla).select('nombre').order('nombre')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data.map((fila) => fila.nombre as string)
}

// Todas las columnas: probabilidad_riesgo trae "meses" y frecuencia_aia "hasta" (su regla automática)
export async function escala(tabla: string): Promise<Escala[]> {
  const { data, error } = await supabase.from(tabla).select('*')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
    .map((fila) => ({
      numero: parseInt(fila.valor, 10),
      valor: fila.valor as string,
      descripcion: fila.descripcion as string,
      meses: fila.meses as number | null | undefined,
      hasta: fila.hasta as number | null | undefined,
    }))
    .sort((a, b) => a.numero - b.numero)
}

// Matriz de dos ejes → Map con clave "eje1-eje2"
export async function matriz(tabla: string, eje1: string, eje2: string) {
  const { data, error } = await supabase.from(tabla).select(`${eje1}, ${eje2}, valor`)
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  const filas = data as unknown as Record<string, number>[]
  return new Map(filas.map((c) => [`${c[eje1]}-${c[eje2]}`, c.valor]))
}

// Colores y destacados de antes de la migración 20261202010000 (cuando aún no estaban en la base)
const COLORES_INICIALES: Record<string, string> = {
  extremo: '#ff0000',
  alto: '#e36c0a',
  importante: '#fac090',
  moderado: '#ffff00',
  bajo: '#ffffff',
  prioritaria: '#00ff00',
  destacada: '#b7f7b7',
  adecuada: '#fbdcc8',
  factible: '#ffff00',
  intrascendente: '#ffffff',
  'no significativo': '#00b050',
  significativo: '#ff0000',
}
const DESTACADOS_INICIALES = ['extremo', 'alto', 'prioritaria', 'destacada', 'significativo']

// Ordenados por valor, de menor a mayor
export async function rangos(tabla: string): Promise<Rango[]> {
  const { data, error } = await supabase.from(tabla).select('*')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data
    .flatMap((fila) => {
      // "1 al 8" → { min: 1, max: 8 }
      const m = /(\d+)\D+(\d+)/.exec(fila.rango)
      if (!m) return []
      const nombre = nombreNivel(fila.descripcion).toLowerCase()
      return [
        {
          min: Number(m[1]),
          max: Number(m[2]),
          descripcion: fila.descripcion as string,
          color: (fila.color as string | undefined) ?? COLORES_INICIALES[nombre] ?? COLOR_SIN_NIVEL,
          destacado: (fila.destacado as boolean | undefined) ?? DESTACADOS_INICIALES.includes(nombre),
        },
      ]
    })
    .sort((a, b) => a.min - b.min)
}

// Catálogo de nombres clasificados como Benéfico o Adverso (aspecto_aia, impacto_aia)
export async function nombresConTipo(tabla: string): Promise<OpcionConTipo[]> {
  const { data, error } = await supabase.from(tabla).select('nombre, tipo').order('nombre')
  if (error) throw new Error(`Tabla "${tabla}": ${error.message}`)
  return data as OpcionConTipo[]
}
