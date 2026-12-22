import { crearModuloRiesgos } from './riesgos'

// Matrices de riesgos por proceso: mismo dashboard, cambia el proceso y su catálogo de actividades.
// Para agregar un proceso basta otra entrada aquí. Los módulos se crean una sola vez
// porque el dashboard recarga datos cuando cambia el módulo.
//   titulo: texto del botón y del dashboard
//   proceso: nombre exacto en procesos_riesgos (p. ej. "Cadena Suministro", sin "de")
//   actividades: tabla que sugiere la columna Fuente / Actividad
export const matriz = (titulo: string, proceso: string, actividades: string | string[]) => ({
  titulo,
  proceso,
  modulo: crearModuloRiesgos(proceso, actividades),
})

const FIJAS = {
  meps: matriz('Manufactura EPS', 'Manufactura EPS', 'actividad_riesgos_meps'),
  epc: matriz('Entrega de Producto al Cliente', 'Entrega de Producto al Cliente', 'actividad_riesgos_epc'),
  dt: matriz('Desarrollo Tecnológico', 'Desarrollo Tecnológico', 'actividad_riesgos_dt'),
  pc: matriz('Programación de la Cadena', 'Programación de la Cadena', 'actividad_riesgos_pc'),
  ceps: matriz('Comercialización EPS', 'Comercialización EPS', 'actividad_riesgos_ceps'),
  gvc: matriz('Generación de Valor Clientes', 'Generación de Valor Clientes', 'actividad_riesgo_gvc'),
  ti: matriz('TI', 'TI', 'actividad_riesgos_ti'),
  ap: matriz('Admon Proyectos', 'Admon Proyectos', 'actividad_riesgo_ap'),
  m: matriz('Mantenimiento', 'Mantenimiento', 'actividad_riesgos_m'),
  cs: matriz('Cadena de Suministro', 'Cadena Suministro', 'actividad_riesgos_cs'),
  ch: matriz('Capital Humano', 'Capital Humano', 'actividad_riesgos_ch'),
  af: matriz('Administración Financiera', 'Administración Financiera', 'actividad_riesgos_af'),
  mash: matriz('MASH', 'MASH', 'actividad_riesgos_mash'),
  calidad: matriz('Gestión de Calidad', 'Gestión de Calidad', 'actividad_riesgos_gc'),
  sesg: matriz('Sustentabilidad & ESG', 'Sustentabilidad & ESG', 'actividad_riesgos_sesg'),
}

// Los procesos creados desde el sitio (botones tipo "proceso") se agregan al cargar el sitio con vista y proceso
// 'proceso_<id>' (config/procesosCreados.ts); creado los distingue de los fijos (sus botones son botones creados)
export type MatrizRiesgos = keyof typeof FIJAS | `proceso_${number}`
export type DefMatrizRiesgos = ReturnType<typeof matriz> & { creado?: boolean }
export const MATRICES_RIESGOS: Record<MatrizRiesgos, DefMatrizRiesgos> = { ...FIJAS } as Record<MatrizRiesgos, DefMatrizRiesgos>

// Procesos en el orden del menú, los creados al final (para la Información Visual): su vista, el valor de la columna
// "proceso" y el nombre original de su botón
export const procesosRiesgos = () =>
  (Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((vista) => ({
    vista,
    proceso: MATRICES_RIESGOS[vista].proceso,
    titulo: MATRICES_RIESGOS[vista].titulo,
  }))
