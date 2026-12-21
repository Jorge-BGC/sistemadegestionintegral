import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from './supabase'

// Tablas que todavía no tienen la columna ultimo_cambio (antes de la migración 20261221010000): se leen sin ella
const sinUltimoCambio = new Set<string>()
const faltaUltimoCambio = (e: PostgrestError | null) => e?.code === '42703' && e.message.includes('ultimo_cambio')

// Operaciones de lectura y escritura de una tabla de registros con llave "id".
// Los editores trabajan sobre la tabla (borrador); el modo lectura lee <tabla>_publicados,
// que solo cambia con "Publicar cambios".
// "filtro" limita el listado a las filas con esos valores (p. ej. { proceso: "Manufactura EPS" })
// y se agrega a cada fila nueva, para que quede dentro de ese mismo filtro.
// Cada fila trae también ultimo_cambio (cuándo la editó una persona por última vez, para resaltarla); la pone la
// base, nunca se envía.
export function tablaRegistros<R, I extends object>(
  tabla: string,
  columnas: string,
  filtro: Record<string, string> = {},
) {
  // Una operación con ultimo_cambio y, si la base aún no la tiene, otra vez sin ella (un error no aplica nada)
  async function conUltimoCambio<T>(
    hacer: (columnas: string) => PromiseLike<{ data: T | null; error: PostgrestError | null }>,
  ) {
    if (!sinUltimoCambio.has(tabla)) {
      const r = await hacer(`${columnas}, ultimo_cambio`)
      if (!faltaUltimoCambio(r.error)) return r
      sinUltimoCambio.add(tabla)
    }
    return hacer(columnas)
  }

  return {
    // De dónde sale el historial de cambios de estos registros
    historial: { tabla, filtro },
    listar: async (publicados: boolean): Promise<R[]> => {
      const origen = publicados ? `${tabla}_publicados` : tabla
      const { data, error } = await conUltimoCambio((c) => supabase.from(origen).select(c).match(filtro).order('id'))
      if (error) throw new Error(`Tabla "${origen}": ${error.message}`)
      return data as unknown as R[]
    },
    crear: async (datos: I): Promise<R> => {
      const { data, error } = await conUltimoCambio((c) =>
        supabase
          .from(tabla)
          .insert({ ...datos, ...filtro })
          .select(c)
          .single(),
      )
      if (error) throw new Error(error.message)
      return data as unknown as R
    },
    actualizar: async (id: number, datos: I): Promise<R> => {
      const { data, error } = await conUltimoCambio((c) =>
        supabase.from(tabla).update(datos).eq('id', id).select(c).single(),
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
