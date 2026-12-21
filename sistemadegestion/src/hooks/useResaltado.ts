import { useCallback, useEffect, useState } from 'react'
import {
  RESALTADO_OMISION,
  guardarResaltado,
  leerResaltado,
  mismoResaltado,
  textoResaltado,
  type Resaltado,
} from '../services/resaltado'

// Configuración del resaltado de cambios de una tabla ('riesgos', 'tp_7'…). Mientras se lee: null (sin resaltar,
// para no pintar con un color que ya cambió). Sin tabla: nunca resalta.
export function useResaltado(tabla: string | undefined) {
  const [leido, setLeido] = useState<{ tabla: string; valor: Resaltado } | null>(null)

  useEffect(() => {
    if (!tabla) return
    let vigente = true
    leerResaltado(tabla).then((valor) => vigente && setLeido({ tabla, valor }))
    return () => {
      vigente = false
    }
  }, [tabla])

  return tabla && leido?.tabla === tabla ? leido.valor : null
}

// Para las pantallas de criterios: lo guardado, el borrador mientras se edita y el guardado
export function useResaltadoCriterio(tabla: string) {
  const [guardado, setGuardado] = useState<{ tabla: string; valor: Resaltado } | null>(null)
  const [borrador, setBorrador] = useState<Resaltado | null>(null)

  useEffect(() => {
    let vigente = true
    leerResaltado(tabla).then((valor) => vigente && setGuardado({ tabla, valor }))
    return () => {
      vigente = false
    }
  }, [tabla])

  const actual = guardado?.tabla === tabla ? guardado.valor : null
  const cambio = borrador !== null && actual !== null && !mismoResaltado(borrador, actual)

  const editar = useCallback(() => setBorrador(actual ?? RESALTADO_OMISION), [actual])
  const cancelar = useCallback(() => setBorrador(null), [])

  const guardar = useCallback(async () => {
    if (!borrador) return
    await guardarResaltado(tabla, borrador)
    setGuardado({ tabla, valor: borrador })
  }, [tabla, borrador])

  return {
    // null mientras se lee
    vista: borrador ?? actual,
    borrador,
    setBorrador,
    editar,
    cancelar,
    cambio,
    guardar,
    // Lo que se avisa antes de guardar
    aviso:
      cambio && borrador && actual
        ? `Resaltado de cambios: de ${textoResaltado(actual)} a ${textoResaltado(borrador)}.`
        : null,
  }
}
