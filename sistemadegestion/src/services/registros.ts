import { supabase } from './supabase'

// Operaciones de lectura y escritura de una tabla de registros con llave "id".
// Los editores trabajan sobre la tabla (borrador); el modo lectura lee <tabla>_publicados,
// que solo cambia con "Publicar cambios".
// "filtro" limita el listado a las filas con esos valores (p. ej. { proceso: "Manufactura EPS" })
// y se agrega a cada fila nueva, para que quede dentro de ese mismo filtro
export function tablaRegistros<R, I extends object>(
  tabla: string,
  columnas: string,
  filtro: Record<string, string> = {},
) {
  return {
    // De dónde sale el historial de cambios de estos registros
    historial: { tabla, filtro },
    listar: async (publicados: boolean): Promise<R[]> => {
      const origen = publicados ? `${tabla}_publicados` : tabla
      const { data, error } = await supabase.from(origen).select(columnas).match(filtro).order('id')
      if (error) throw new Error(`Tabla "${origen}": ${error.message}`)
      return data as unknown as R[]
    },
    crear: async (datos: I): Promise<R> => {
      const { data, error } = await supabase
        .from(tabla)
        .insert({ ...datos, ...filtro })
        .select(columnas)
        .single()
      if (error) throw new Error(error.message)
      return data as unknown as R
    },
    actualizar: async (id: number, datos: I): Promise<R> => {
      const { data, error } = await supabase.from(tabla).update(datos).eq('id', id).select(columnas).single()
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
