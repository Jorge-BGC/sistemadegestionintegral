import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from './supabase'

// Columnas opcionales que una tabla todavía no tiene (la base aún sin su migración): se leen y escriben sin ellas.
// ultimo_cambio (20261221010000) en todas; otras las pide cada módulo (p. ej. los comentarios de riesgos).
const faltantes = new Map<string, Set<string>>()
const faltanDe = (tabla: string) => faltantes.get(tabla) ?? faltantes.set(tabla, new Set()).get(tabla)!

// La columna opcional que la base dice que no existe: al leer (42703, "column riesgos.x does not exist") o al
// escribir (PGRST204, "Could not find the 'x' column")
function opcionalQueFalta(e: PostgrestError | null, opcionales: string[]) {
  if (e?.code !== '42703' && e?.code !== 'PGRST204') return null
  return opcionales.find((c) => e.message.includes(`.${c} `) || e.message.includes(`'${c}'`)) ?? null
}

// Operaciones de lectura y escritura de una tabla de registros con llave "id".
// Los editores trabajan sobre la tabla (borrador); el modo lectura lee <tabla>_publicados,
// que solo cambia con "Publicar cambios".
// "filtro" limita el listado a las filas con esos valores (p. ej. { proceso: "Manufactura EPS" })
// y se agrega a cada fila nueva, para que quede dentro de ese mismo filtro.
// Cada fila trae también ultimo_cambio (cuándo la editó una persona por última vez, para resaltarla); la pone la
// base, nunca se envía.
// opcionales: columnas que el módulo lee y escribe si la base ya las tiene (si no, sin ellas; un dato escrito en una
// que falta da un error claro en lugar de perderse)
export function tablaRegistros<R, I extends object>(
  tabla: string,
  columnas: string,
  filtro: Record<string, string> = {},
  opcionales: string[] = [],
) {
  const todas = ['ultimo_cambio', ...opcionales]
  const faltan = faltanDe(tabla)

  // Una operación con las columnas opcionales que haya y, si la base dice que falta una, otra vez sin ella (un error
  // no aplica nada). datos: lo que se escribe, sin las que faltan
  async function conOpcionales<T>(
    hacer: (columnas: string, datos: Record<string, unknown>) => PromiseLike<{ data: T | null; error: PostgrestError | null }>,
    datos: Record<string, unknown> = {},
  ) {
    for (;;) {
      const sinFaltantes = Object.fromEntries(Object.entries(datos).filter(([k]) => !faltan.has(k)))
      const perdido = Object.keys(datos).find((k) => faltan.has(k) && datos[k] !== null && datos[k] !== '')
      if (perdido) throw new Error(`la base todavía no tiene la columna «${perdido}»; no se guardó nada`)
      const pedidas = todas.filter((c) => !faltan.has(c))
      const r = await hacer([columnas, ...pedidas].join(', '), sinFaltantes)
      // Otra lectura al mismo tiempo pudo marcarla ya como faltante: se reintenta si esta vez se pidió
      const falta = opcionalQueFalta(r.error, todas)
      if (!falta || (!pedidas.includes(falta) && !(falta in sinFaltantes))) return r
      faltan.add(falta)
    }
  }

  return {
    // De dónde sale el historial de cambios de estos registros
    historial: { tabla, filtro },
    listar: async (publicados: boolean): Promise<R[]> => {
      const origen = publicados ? `${tabla}_publicados` : tabla
      const { data, error } = await conOpcionales((c) => supabase.from(origen).select(c).match(filtro).order('id'))
      if (error) throw new Error(`Tabla "${origen}": ${error.message}`)
      return data as unknown as R[]
    },
    crear: async (datos: I): Promise<R> => {
      const { data, error } = await conOpcionales(
        (c, d) =>
          supabase
            .from(tabla)
            .insert({ ...d, ...filtro })
            .select(c)
            .single(),
        datos as Record<string, unknown>,
      )
      if (error) throw new Error(error.message)
      return data as unknown as R
    },
    actualizar: async (id: number, datos: I): Promise<R> => {
      const { data, error } = await conOpcionales(
        (c, d) => supabase.from(tabla).update(d).eq('id', id).select(c).single(),
        datos as Record<string, unknown>,
      )
      if (error) throw new Error(error.message)
      return data as unknown as R
    },
    borrar: async (id: number) => {
      const { error } = await supabase.from(tabla).delete().eq('id', id)
      // Llave foránea: una tabla creada (columna "Relación con…") apunta a este registro
      if (error?.code === '23503')
        throw new Error('un registro de otra tabla está relacionado con este. Quita esa relación primero.')
      if (error) throw new Error(error.message)
    },
  }
}
