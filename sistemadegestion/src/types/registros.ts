import type { ReactNode } from 'react'

// Tipos compartidos por todos los dashboards de registros (riesgos, oportunidades, …)

export type Registro = { id: number }

export type Escala = {
  numero: number
  valor: string
  descripcion: string
}

export type Rango = {
  min: number
  max: number
  descripcion: string
}

// Resultado de cruzar dos escalas en una matriz y ubicarlo en un rango
export type Nivel = {
  valor: number
  descripcion: string
}

// Valor de catálogo clasificado (Benéfico / Adverso); tipo null si aún no se clasificó
export type OpcionConTipo = {
  nombre: string
  tipo: string | null
}

export type Cambiar<B> = (campo: keyof B, valor: string) => void

export const NUEVO = 'nuevo'

// Fila en edición: el id de un registro, NUEVO para uno por crear, o null si no se edita nada
export type Editando = number | typeof NUEVO | null

// Lo que una celda de solo lectura puede necesitar además del registro y los catálogos
export type ContextoFila = {
  editable: boolean
  // Vuelve a leer registros y catálogos (p. ej. después de una acción que cambia datos en la base)
  recargar: () => void
}

// R: registro guardado · B: borrador del formulario (todo texto) · C: catálogos del módulo
export type Columna<R, B, C> = {
  titulo: string
  className?: string
  // ctx: si quien mira puede editar y cómo pedir que se recarguen los datos (para celdas con acciones propias)
  ver: (r: R, cat: C, ctx: ContextoFila) => ReactNode
  editar: (b: B, cambiar: Cambiar<B>, cat: C) => ReactNode
}

// Un grupo sin título no genera fila de encabezado agrupado
export type Grupo<R, B, C> = {
  titulo: string
  columnas: Columna<R, B, C>[]
}

// Todo lo que un dashboard necesita saber de su tabla. I: datos que se envían a la base.
export type Modulo<R extends Registro, I, B, C> = {
  nombre: string
  textoVacio: string
  grupos: Grupo<R, B, C>[]
  sugerencias: (cat: C) => [id: string, valores: string[]][]
  // publicados: true en modo lectura (por si algún catálogo depende de datos publicados)
  cargarCatalogos: (publicados: boolean) => Promise<C>
  // publicados: true en modo lectura (lo publicado), false para editores (el borrador)
  listar: (publicados: boolean) => Promise<R[]>
  crear: (datos: I) => Promise<R>
  actualizar: (id: number, datos: I) => Promise<R>
  borrar: (id: number) => Promise<void>
  vacio: () => B
  aBorrador: (r: R) => B
  aDatos: (b: B) => I
  faltantes: (b: B) => string[]
  confirmarBorrado: (r: R) => string
  // Opcional: algo que va arriba de la tabla (p. ej. los pendientes del editor en riesgos)
  panel?: (cat: C, ctx: ContextoFila) => ReactNode
}
