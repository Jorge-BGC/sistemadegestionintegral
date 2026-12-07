import { useCallback, useEffect, useState } from 'react'
import { listarElementos } from '../services/elementos'
import { leerEstructuraMatrices, listarTablas } from '../services/tablas'
import type { ElementoCreado, EstructuraMatrices, TablaPersonalizada } from '../types/tablas'

type Creados = { elementos: ElementoCreado[]; tablas: TablaPersonalizada[]; matrices: EstructuraMatrices }
const NADA: Creados = { elementos: [], tablas: [], matrices: { columnas: {}, originales: {} } }

// Lo creado desde el sitio: botones (páginas, tablas, archivos) y la definición de las tablas. Los editores
// ven todo; el modo lectura, lo publicado (lo decide la base). Sin las migraciones, simplemente no hay nada.
async function leer(): Promise<Creados> {
  const [elementos, tablas, matrices] = await Promise.all([listarElementos(), listarTablas(), leerEstructuraMatrices()])
  return { elementos, tablas, matrices }
}

export function useCreados(editor: string | null) {
  const [creados, setCreados] = useState<Creados>(NADA)
  // Ya se leyó al menos una vez (para saber si algo de verdad no existe)
  const [lista, setLista] = useState(false)

  useEffect(() => {
    let vigente = true
    leer()
      .then((c) => vigente && setCreados(c))
      .catch(() => vigente && setCreados(NADA))
      .finally(() => vigente && setLista(true))
    return () => {
      vigente = false
    }
  }, [editor])

  // Vuelve a leer y termina cuando ya está al día (p. ej. antes de abrir algo recién creado)
  const recargar = useCallback(async () => {
    try {
      setCreados(await leer())
    } catch {
      setCreados(NADA)
    }
  }, [])

  return { ...creados, lista, recargar }
}
