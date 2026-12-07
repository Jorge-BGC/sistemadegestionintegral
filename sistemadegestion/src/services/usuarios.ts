import { supabase } from './supabase'

// Administración de usuarios (solo administradores; la base lo exige en cada función).
// Crear cuentas y asignar contraseñas pasa por la función del servidor "usuarios" (lleva la llave secreta,
// que nunca está en la página); lo demás son funciones de la base (migración 20261205000000).

export type Usuario = {
  email: string
  admin: boolean
  agregado: string | null
  agregadoPor: string | null
  ultimoAcceso: string | null
  conCuenta: boolean
}

export type MovimientoUsuario = { id: number; fecha: string; usuario: string; correo: string; accion: string }

export const CONTRASENA_MINIMA = 8

export async function esAdmin() {
  const { data, error } = await supabase.rpc('es_admin')
  return !error && data === true
}

export async function listarUsuarios(): Promise<Usuario[]> {
  const { data, error } = await supabase.rpc('listar_usuarios')
  if (error) throw new Error(error.message)
  return (data as Record<string, unknown>[]).map((u) => ({
    email: u.email as string,
    admin: u.admin as boolean,
    agregado: (u.agregado as string | null) ?? null,
    agregadoPor: (u.agregado_por as string | null) ?? null,
    ultimoAcceso: (u.ultimo_acceso as string | null) ?? null,
    conCuenta: u.con_cuenta as boolean,
  }))
}

export async function historialUsuarios(): Promise<MovimientoUsuario[]> {
  const { data, error } = await supabase.rpc('historial_de_usuarios')
  if (error) throw new Error(error.message)
  return data as MovimientoUsuario[]
}

export async function cambiarRol(email: string, admin: boolean) {
  const { error } = await supabase.rpc('cambiar_rol_usuario', { p_email: email, p_admin: admin })
  if (error) throw new Error(error.message)
}

export async function quitarAcceso(email: string) {
  const { error } = await supabase.rpc('quitar_usuario', { p_email: email })
  if (error) throw new Error(error.message)
}

// Llama a la función del servidor; sus errores vienen en el cuerpo ({ error })
async function servidor(cuerpo: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('usuarios', { body: cuerpo })
  if (error) {
    let mensaje = error.message
    const respuesta = (error as { context?: Response }).context
    try {
      if (respuesta) mensaje = ((await respuesta.json()) as { error?: string }).error ?? mensaje
    } catch {
      // sin cuerpo: queda el mensaje general
    }
    throw new Error(mensaje)
  }
  return data as Record<string, unknown>
}

// Crea la cuenta (si no existía) y le da acceso. existia = ya tenía cuenta: conserva su contraseña.
export async function agregarUsuario(email: string, contrasena: string, admin: boolean) {
  const r = await servidor({ accion: 'crear', email, contrasena, admin })
  return { existia: r.existia === true }
}

export async function asignarContrasena(email: string, contrasena: string) {
  await servidor({ accion: 'contrasena', email, contrasena })
}

// La propia: se confirma la actual antes de cambiarla
export async function cambiarMiContrasena(email: string, actual: string, nueva: string) {
  const { error: errorActual } = await supabase.auth.signInWithPassword({ email, password: actual })
  if (errorActual) throw new Error('La contraseña actual no es correcta.')
  const { error } = await supabase.auth.updateUser({ password: nueva })
  if (error) throw new Error(error.message)
}
