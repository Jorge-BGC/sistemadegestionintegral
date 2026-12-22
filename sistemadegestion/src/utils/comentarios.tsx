import CampoComentario from '../components/CampoComentario/CampoComentario'
import VerComentario from '../components/VerComentario/VerComentario'
import type { Columna } from '../types/registros'

// Comentarios con el botón "i" (migración 20261222020000): cada registro de una matriz o tabla creada guarda los
// suyos en la columna "comentarios" ({ columna: texto }). La columna se identifica por su encabezado original
// ("Causa") en las columnas originales de las matrices y por su campo ("c12") en las propias y en las tablas
// creadas. Qué columnas los permiten se elige en "Editar estructura" ("Permitir comentario").
//
// En el formulario, todos los comentarios van juntos en el campo "comentarios" del borrador, como texto JSON (el
// borrador solo guarda textos). Así también se conservan los de columnas que ya no permiten comentario.

export const CAMPO_COMENTARIOS = 'comentarios'

export type Comentarios = Record<string, string>

// Lo guardado ({ … } o null) → los comentarios con texto
export function comentariosDe(v: unknown): Comentarios {
  let o = v
  if (typeof v === 'string') {
    try {
      o = v.trim() ? JSON.parse(v) : null
    } catch {
      o = null
    }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {}
  return Object.fromEntries(
    Object.entries(o as Record<string, unknown>).filter(
      (e): e is [string, string] => typeof e[1] === 'string' && e[1].trim() !== '',
    ),
  )
}

// Lo guardado → el texto del borrador ('' = sin comentarios)
export const comentariosABorrador = (v: unknown) => {
  const c = comentariosDe(v)
  return Object.keys(c).length ? JSON.stringify(c) : ''
}

// El texto del borrador → lo que se guarda (null = sin comentarios)
export const comentariosADatos = (t: string | undefined): Comentarios | null => {
  const c = Object.fromEntries(Object.entries(comentariosDe(t ?? '')).map(([k, v]) => [k, v.trim()]))
  return Object.keys(c).length ? c : null
}

// Una columna con comentario: en la celda, el botón "i" si hay comentario; en el formulario, junto al campo.
// clave: cómo se identifica la columna en "comentarios"; etiqueta: su encabezado visible.
export function conComentario<R, B, C>(col: Columna<R, B, C>, clave: string, etiqueta: string): Columna<R, B, C> {
  return {
    ...col,
    ver: (r, cat, ctx) => {
      const valor = col.ver(r, cat, ctx)
      const comentario = comentariosDe((r as Record<string, unknown>)[CAMPO_COMENTARIOS])[clave]
      return comentario ? <VerComentario texto={valor} comentario={comentario} etiqueta={etiqueta} /> : valor
    },
    editar: (b, cambiar, cat) => {
      const borrador = b as Record<string, unknown>
      const todos = comentariosDe(borrador[CAMPO_COMENTARIOS])
      return (
        <CampoComentario
          comentario={todos[clave] ?? ''}
          etiqueta={etiqueta}
          onChange={(texto) => {
            const nuevos = { ...comentariosDe(borrador[CAMPO_COMENTARIOS]) }
            if (texto.trim()) nuevos[clave] = texto.trim()
            else delete nuevos[clave]
            cambiar(CAMPO_COMENTARIOS as keyof B, Object.keys(nuevos).length ? JSON.stringify(nuevos) : '')
          }}
        >
          {col.editar(b, cambiar, cat)}
        </CampoComentario>
      )
    },
  }
}
