import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import { esEditor } from '../services/sesion'
import { esAdmin } from '../services/usuarios'

export type Sesion = {
  // Correo del editor con sesión iniciada; null en modo lectura
  editor: string | null
  // El editor además administra usuarios (pantalla "Usuarios")
  admin: boolean
  // Ya se sabe si hay sesión y si es de un editor (hasta entonces no se muestra nada)
  lista: boolean
}

// Sigue la sesión de Supabase (se conserva en el navegador entre visitas)
// y solo la considera editora si el correo está autorizado en la tabla editores.
export function useSesion(): Sesion {
  const [sesion, setSesion] = useState<Sesion>({ editor: null, admin: false, lista: false })

  useEffect(() => {
    let vigente = true

    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      const email = s?.user.email ?? null
      if (!email) {
        setSesion({ editor: null, admin: false, lista: true })
        return
      }
      // Fuera del callback: Supabase no permite otras llamadas dentro de él
      setTimeout(async () => {
        const [autorizado, administra] = await Promise.all([esEditor(), esAdmin()])
        if (!vigente) return
        // Mismo valor: no rehacer la pantalla (al renovar el token se avisa otra vez)
        setSesion((a) =>
          a.lista && a.editor === (autorizado ? email : null) && a.admin === (autorizado && administra)
            ? a
            : { editor: autorizado ? email : null, admin: autorizado && administra, lista: true },
        )
      })
    })

    return () => {
      vigente = false
      data.subscription.unsubscribe()
    }
  }, [])

  return sesion
}
