import { useCallback, useEffect, useState } from 'react'
import { leerDatosProcesos, listarElementos } from '../services/elementos'
import { leerEstructuraMatrices, listarTablas } from '../services/tablas'
import type { DatosProceso, ElementoCreado, EstructuraMatrices, TablaPersonalizada } from '../types/tablas'

// datos: los de cada proceso o área creada, por id de su botón
type Creados = {
  elementos: ElementoCreado[]
  tablas: TablaPersonalizada[]
  matrices: EstructuraMatrices
  datos: Map<number, DatosProceso>
}
const NADA: Creados = { elementos: [], tablas: [], matrices: { columnas: {}, originales: {} }, datos: new Map() }

type Lectura = { parcial: Partial<Creados>; error: string | null }

// Lo creado desde el sitio: botones (páginas, tablas, archivos) y la definición de las tablas. Los editores
// ven todo; el modo lectura, lo publicado (lo decide la base). Cada parte se lee por separado: si una falla, las
// demás se muestran igual y se avisa cuál faltó (antes, un solo error ocultaba todo lo creado).
async function leer(): Promise<Lectura> {
  const [elementos, tablas, matrices, datos] = await Promise.allSettled([
    listarElementos(),
    listarTablas(),
    leerEstructuraMatrices(),
    leerDatosProcesos(),
  ])
  const parcial: Partial<Creados> = {}
  const fallas: string[] = []
  if (elementos.status === 'fulfilled') parcial.elementos = elementos.value
  else fallas.push('los botones creados')
  if (tablas.status === 'fulfilled') parcial.tablas = tablas.value
  else fallas.push('las tablas creadas')
  if (matrices.status === 'fulfilled') parcial.matrices = matrices.value
  else fallas.push('las columnas propias de las matrices')
  if (datos.status === 'fulfilled') parcial.datos = datos.value
  else fallas.push('los datos de los procesos y áreas creados')
  return { parcial, error: fallas.length ? `No se pudieron cargar ${fallas.join(', ')}.` : null }
}

export function useCreados(editor: string | null) {
  const [creados, setCreados] = useState<Creados>(NADA)
  // Ya se leyó al menos una vez (para saber si algo de verdad no existe)
  const [lista, setLista] = useState(false)
  // Para quién se leyó lo que hay (undefined: aún nada); al día = leído para el editor actual
  const [leidoPara, setLeidoPara] = useState<string | null | undefined>(undefined)
  // Qué no se pudo leer en la última lectura (null: todo bien)
  const [error, setError] = useState<string | null>(null)

  // Al recargar, lo que falló conserva lo último que se había leído; al entrar o salir del modo editor, queda vacío
  // (no se siguen mostrando botones sin publicar a quien ya no es editor)
  const aplicar = useCallback(({ parcial, error }: Lectura, conservar: boolean) => {
    setCreados((antes) => ({ ...(conservar ? antes : NADA), ...parcial }))
    setError(error)
  }, [])

  useEffect(() => {
    let vigente = true
    leer()
      .then((l) => vigente && aplicar(l, false))
      .finally(() => {
        if (!vigente) return
        setLista(true)
        setLeidoPara(editor)
      })
    return () => {
      vigente = false
    }
  }, [editor, aplicar])

  // Vuelve a leer y termina cuando ya está al día (p. ej. antes de abrir algo recién creado)
  const recargar = useCallback(async () => {
    aplicar(await leer(), true)
  }, [aplicar])

  return { ...creados, lista, alDia: leidoPara === editor, error, recargar }
}
