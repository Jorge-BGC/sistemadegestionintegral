import type { ReactNode } from 'react'

// Tipos compartidos por todos los dashboards de registros (riesgos, oportunidades, …)

export type Registro = {
  id: number
  // Cuándo lo editó una persona por última vez (lo pone la base; migración 20261221010000). Sin la columna: undefined
  ultimo_cambio?: string | null
}

export type Escala = {
  numero: number
  valor: string
  descripcion: string
  // Regla automática guardada en la escala (migración 20261202010000):
  // Probabilidad de riesgos: el nivel aplica hasta estos meses desde el cierre de acciones (el más bajo: null)
  meses?: number | null
  // Frecuencia de aspectos: el nivel aplica hasta estas materializaciones en el periodo (el más alto: null)
  hasta?: number | null
}

export type Rango = {
  min: number
  max: number
  // "Extremo: Es necesario establecer acciones" (nombre del nivel antes de los dos puntos)
  descripcion: string
  // Color oficial del nivel ("#ff0000")
  color: string
  // Cuenta para el indicador principal de la Información Visual (Requieren atención, Para abordar…)
  destacado: boolean
}

// Resultado de cruzar dos escalas en una matriz y ubicarlo en un rango
export type Nivel = {
  valor: number
  descripcion: string
  color: string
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
  // Historial de cambios (migración 20261207000000): de qué tabla y matriz son los registros. Lo pone
  // tablaRegistros; sin esto la pantalla no muestra historial.
  historial?: OrigenHistorial
  // Nombre visible de cada campo de la base en el historial ("evento_riesgo" → "Evento / Riesgo")
  etiquetas?: Record<string, string>
  // «Importar desde Excel» (tablas creadas): las columnas que se pueden cargar y cómo pasa cada texto al borrador
  importar?: (cat: C) => CampoImportable<B>[]
}

// Una columna que se carga desde Excel: su título (para reconocerla en el archivo) y cómo leer su texto
export type CampoImportable<B> = {
  campo: keyof B
  titulo: string
  // El texto del archivo → el del formulario ('' = sin dato) y, si hace falta, cómo mostrarlo en la revisión (una
  // fecha que en Excel es un número: "46296" → "01/10/2026"); o qué tiene de malo
  convertir: (texto: string) => { valor: string; ver?: string } | { error: string }
}

export type OrigenHistorial = {
  // Tabla del borrador: 'riesgos', 'tp_7'…
  tabla: string
  // La matriz dentro de la tabla (p. ej. { proceso: 'TI' }); vacío = toda la tabla
  filtro: Record<string, string>
}
