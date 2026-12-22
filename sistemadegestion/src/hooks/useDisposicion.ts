import { useCallback, useEffect, useState } from 'react'
import { guardarOrden, guardarPersonalizacion, leerMenus, ocultarBoton } from '../services/disposicion'
import type { DatosMenus, Personalizacion } from '../services/disposicion'

const VACIO: DatosMenus = { ordenes: new Map(), personalizacion: new Map(), ocultos: new Map() }

// Orden, nombres, colores y títulos de los menús ("Modo editor"). El editor ve su borrador; el modo
// lectura, lo publicado. Si las tablas aún no existen (migración sin ejecutar), todo queda como el original.
export function useDisposicion(editor: string | null) {
  const [datos, setDatos] = useState<DatosMenus>(VACIO)
  // Para quién se leyó lo que hay (undefined: aún nada). Mientras no sea el editor actual, no está listo
  const [leidoPara, setLeidoPara] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    let vigente = true
    leerMenus(editor === null)
      .then((d) => vigente && setDatos(d))
      .catch(() => vigente && setDatos(VACIO))
      .finally(() => vigente && setLeidoPara(editor))
    return () => {
      vigente = false
    }
  }, [editor])

  const orden = useCallback((menu: string) => datos.ordenes.get(menu), [datos])
  const personalizacion = useCallback((menu: string) => datos.personalizacion.get(menu), [datos])

  const guardarOrdenMenu = useCallback(async (menu: string, nuevo: string[] | null) => {
    await guardarOrden(menu, nuevo)
    setDatos((d) => {
      const ordenes = new Map(d.ordenes)
      if (nuevo) ordenes.set(menu, nuevo)
      else ordenes.delete(menu)
      return { ...d, ordenes }
    })
  }, [])

  // archivo: icono nuevo por subir (null = se queda el de p.icono)
  const guardarElemento = useCallback(
    async (menu: string, elemento: string, p: Personalizacion, archivo: File | null) => {
      const anterior = datos.personalizacion.get(menu)?.get(elemento)?.icono ?? null
      const guardado = await guardarPersonalizacion(menu, elemento, p, archivo, anterior)
      setDatos((d) => {
        const personalizacion = new Map(d.personalizacion)
        const delMenu = new Map(personalizacion.get(menu))
        if (guardado.texto === null && guardado.color === null && guardado.icono === null) delMenu.delete(elemento)
        else delMenu.set(elemento, guardado)
        personalizacion.set(menu, delMenu)
        return { ...d, personalizacion }
      })
    },
    [datos],
  )

  const ocultos = useCallback((menu: string) => datos.ocultos.get(menu) ?? new Set<string>(), [datos])

  // Ocultar (true) o restaurar (false) un botón original de un menú
  const ocultar = useCallback(async (menu: string, elemento: string, ocultar: boolean) => {
    await ocultarBoton(menu, elemento, ocultar)
    setDatos((d) => {
      const conjunto = new Set(d.ocultos.get(menu))
      if (ocultar) conjunto.add(elemento)
      else conjunto.delete(elemento)
      return { ...d, ocultos: new Map(d.ocultos).set(menu, conjunto) }
    })
  }, [])

  // Volver a leer todo (p. ej. después de mover un botón a otro menú: su nombre, color y oculto se fueron con él)
  const recargar = useCallback(async () => {
    setDatos(await leerMenus(editor === null))
  }, [editor])

  const listo = leidoPara === editor
  return { listo, orden, personalizacion, ocultos, ocultar, guardarOrden: guardarOrdenMenu, guardarElemento, recargar }
}
