// Tablas creadas desde el sitio (migración 20261203000000_tablas_personalizadas)

export type TipoColumna = 'texto' | 'numero' | 'fecha' | 'opciones' | 'si_no' | 'relacion' | 'calculada'

// ── Columnas calculadas (fase 4, migración 20261204000000). Sin fórmulas libres: una de estas formas.
// Las referencias a otras columnas son su campo ("c12") al guardarse, o su clave del diseñador al editar.
export type Operando = { ref: string } | { numero: number }
// texto: qué indica el nivel (se escribe en "Criterios de evaluación")
export type NivelCruce = { nombre: string; max: number; color: string; texto?: string }
export type Calculo =
  | { tipo: 'operacion'; op: '+' | '-' | '*' | '/'; a: Operando; b: Operando }
  | { tipo: 'fecha_mas'; ref: string; cantidad: number; unidad: 'dias' | 'meses' | 'anios' }
  | { tipo: 'dias_entre'; desde: string; hasta: string } // una referencia o 'hoy'
  | {
      tipo: 'condicion'
      ref: string
      comparador: '<' | '<=' | '=' | '>=' | '>' | '<>'
      valor: string
      si: string
      si_no: string
    }
  | { tipo: 'conteo'; tabla: string; columna: string } // registros de otra tabla cuya relación apunta a este
  | { tipo: 'matriz'; eje_y: string; eje_x: string; celdas: Record<string, number>; niveles: NivelCruce[] }
export type CalculoMatriz = Extract<Calculo, { tipo: 'matriz' }>
export type TipoCalculo = Calculo['tipo']

export type ColumnaPersonalizada = {
  id: number
  nombre: string
  tipo: TipoColumna
  obligatoria: boolean
  // Solo tipo "opciones"
  opciones: string[]
  // Qué significa cada opción (solo las que tienen descripción): botón "i"
  descripciones: Record<string, string>
  orden: number
  // Archivada: no se muestra ni se exige, pero sus datos se conservan
  archivada: boolean
  // Solo tipo "relacion": tabla a la que apunta ('riesgos', 'oportunidades', 'aspectos_ambientales', 'tp_<id>')
  relacion: string | null
  // Solo tipo "calculada": qué calcula (con referencias "c<id>")
  calculo: Calculo | null
  // "Permitir comentario": botón "i" para comentar el dato (migración 20261222020000)
  comentario: boolean
}

export type TablaPersonalizada = {
  id: number
  nombre: string
  // En singular y minúsculas: "desecho" → "Agregar desecho"
  nombreRegistro: string
  descripcion: string
  // false: aún no se publica (solo la ven los editores)
  publicada: boolean
  // false: la tabla no muestra el botón "Información Visual" (migración 20261216000000)
  informacionVisual: boolean
  columnas: ColumnaPersonalizada[]
}

// Un registro de una tabla creada: id más una columna física c<id> por cada columna
export type RegistroLibre = { id: number } & Record<string, unknown>

// ── Diseño de una tabla nueva (todo como texto, tal como se escribe)

// Una opción de una lista. id estable mientras se edita; origen: la opción guardada de la que viene (null = nueva),
// para que los registros la sigan si cambia de nombre
export type OpcionBorrador = { id: string; origen: string | null; nombre: string; descripcion: string }

export type ColumnaBorrador = {
  // Solo para la lista mientras se diseña
  clave: string
  // Columna ya guardada (al editar la estructura); null si es nueva
  id: number | null
  // Tipo con que está guardada (null si es nueva): si tipo es otro, al guardar se convierten sus datos
  tipoGuardado: TipoColumna | null
  nombre: string
  tipo: TipoColumna
  obligatoria: boolean
  // Solo tipo "opciones"
  opciones: OpcionBorrador[]
  archivada: boolean
  // Tipo "relacion": tabla a la que apunta
  relacion: string
  // Tipo "calculada": qué calcula (referencias con la clave de la columna en el diseñador)
  calculo: Calculo | null
  comentario: boolean
}

export type DisenoTabla = {
  nombre: string
  nombreRegistro: string
  descripcion: string
  informacionVisual: boolean
  columnas: ColumnaBorrador[]
}

// ── Botones creados desde el sitio ("Crear", migración 20261203010000)

// proceso: matriz de riesgos (y su evaluación de oportunidades) de un proceso nuevo; area: matriz de aspectos de un
// área nueva (migración 20261222060000)
export type TipoElemento = 'menu' | 'tabla' | 'archivo' | 'proceso' | 'area'

// Lo que necesita la matriz de un proceso o un área creada (datos_procesos_creados)
export type DatosProceso = {
  // Área: valores de la columna Proceso (con uno, ya viene puesto)
  procesos: string[]
  // Proceso: sugerencias de Fuente / Actividad; área: catálogo de Actividad / Subactividad
  actividades: string[] | { principal: string; sub: string }[]
  // Área: matriz de riesgos relacionada ('proceso_<id>') o null
  procesoRiesgos: string | null
}

export type ElementoCreado = {
  id: number
  // Clave del menú donde está el botón: 'inicio', 'riesgos', 'menu_<id>'…
  menu: string
  // Nombre original (identifica al botón para su orden y personalización)
  nombre: string
  tipo: TipoElemento
  // Solo tipo "tabla"
  tablaId: number | null
  publicada: boolean
}

// ── Estructura de las matrices originales (migración 20261203040000)

// Matrices con estructura editable (nombre de su tabla)
export type MatrizEditable = 'riesgos' | 'oportunidades' | 'aspectos_ambientales'

// Cambio sobre una columna original: encabezado nuevo (null = el original) y si está oculta
// y si permite comentario (sin la migración 20261222020000, comentario no viene)
export type ColumnaOriginal = { clave: string; titulo: string | null; oculta: boolean; comentario?: boolean }

export type EstructuraMatrices = {
  // Columnas propias de cada matriz
  columnas: Partial<Record<MatrizEditable, ColumnaPersonalizada[]>>
  // Encabezados cambiados y columnas ocultas de cada matriz
  originales: Partial<Record<MatrizEditable, ColumnaOriginal[]>>
}

// Al editar: una columna original (el encabezado como texto; '' = el original)
export type OriginalBorrador = { clave: string; titulo: string; oculta: boolean; ocultable: boolean; comentario: boolean }
