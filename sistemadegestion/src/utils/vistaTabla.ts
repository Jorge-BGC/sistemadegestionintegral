// Búsqueda, filtros y orden de una tabla, guardados para encontrarlos igual al salir y volver a ella. Se guardan
// en el navegador mientras la pestaña siga abierta (sessionStorage), una vez por tabla. Las columnas se guardan por
// su título, no por su lugar: si la estructura cambia, lo que ya no existe se ignora.

export type VistaGuardada = {
  busqueda: string
  filtros: { columna: string; valor: string }[]
  soloCambios: boolean
  orden: { columna: string; dir: 1 | -1 } | null
}

const PREFIJO = 'vista-tabla:'

const VACIA: VistaGuardada = { busqueda: '', filtros: [], soloCambios: false, orden: null }

export function leerVista(clave: string): VistaGuardada {
  try {
    const v = JSON.parse(sessionStorage.getItem(PREFIJO + clave) ?? 'null') as Partial<VistaGuardada> | null
    if (!v || typeof v !== 'object') return VACIA
    return {
      busqueda: typeof v.busqueda === 'string' ? v.busqueda : '',
      filtros: Array.isArray(v.filtros)
        ? v.filtros.filter((f) => typeof f?.columna === 'string' && typeof f?.valor === 'string')
        : [],
      soloCambios: v.soloCambios === true,
      orden:
        v.orden && typeof v.orden.columna === 'string' && (v.orden.dir === 1 || v.orden.dir === -1) ? v.orden : null,
    }
  } catch {
    return VACIA
  }
}

export function guardarVista(clave: string, v: VistaGuardada) {
  try {
    const vacia = !v.busqueda && !v.filtros.length && !v.soloCambios && !v.orden
    if (vacia) sessionStorage.removeItem(PREFIJO + clave)
    else sessionStorage.setItem(PREFIJO + clave, JSON.stringify(v))
  } catch {
    // Sin espacio o sin permiso para guardar: la tabla sigue funcionando, solo no recuerda
  }
}

// ── Columnas ocultas: cada quien elige qué columnas ver. Se recuerdan en este navegador (localStorage, también al
// cerrarlo) por sección (todas las matrices de Riesgos comparten las suyas), por el título de cada columna

const PREFIJO_COLUMNAS = 'columnas-tabla:'

export function leerOcultas(clave: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PREFIJO_COLUMNAS + clave) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

export function guardarOcultas(clave: string, titulos: string[]) {
  try {
    if (titulos.length) localStorage.setItem(PREFIJO_COLUMNAS + clave, JSON.stringify(titulos))
    else localStorage.removeItem(PREFIJO_COLUMNAS + clave)
  } catch {
    // Sin permiso para guardar: las columnas se ocultan igual, solo no se recuerdan
  }
}
