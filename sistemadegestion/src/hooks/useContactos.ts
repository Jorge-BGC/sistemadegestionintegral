import { useCallback, useEffect, useState } from 'react'
import { CONTACTOS, type ClaveContacto } from '../config/sitio'
import { guardarContacto, leerContactos } from '../services/contactos'

// Botones de contacto del pie con su correo: el de la base si se pudo leer; si no, el del código
export function useContactos(editor: string | null) {
  const [correos, setCorreos] = useState<Map<ClaveContacto, string>>(new Map())
  // Para quién se leyó lo que hay (undefined: aún nada). Hasta leer lo del usuario actual los botones no se muestran
  // (para no enlazar a un correo que ya cambió)
  const [leidoPara, setLeidoPara] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    let vigente = true
    leerContactos(editor === null)
      .then((c) => vigente && setCorreos(c))
      .catch(() => vigente && setCorreos(new Map()))
      .finally(() => vigente && setLeidoPara(editor))
    return () => {
      vigente = false
    }
  }, [editor])

  const guardar = useCallback(async (clave: ClaveContacto, correo: string) => {
    await guardarContacto(clave, correo)
    setCorreos((c) => new Map(c).set(clave, correo))
  }, [])

  const contactos = CONTACTOS.map((c) => ({ ...c, correo: correos.get(c.clave) ?? c.correo }))
  return { listo: leidoPara === editor, contactos, guardar }
}
