import AccionesProceso from '../components/AccionesProceso/AccionesProceso'
import { MATRICES_ASPECTOS, crearModuloAspectos, matrizAspectos, type MatrizAspectos } from './aspectos'
import { MATRICES_OPORTUNIDADES, oportunidadesDe, type MatrizOportunidades } from './matricesOportunidades'
import { MATRICES_RIESGOS, matriz, type MatrizRiesgos } from './matricesRiesgos'
import type { AreaAspectos } from '../services/aspectos'
import type { ActividadCatalogo } from '../types/aspectos'
import type { Modulo, Registro } from '../types/registros'
import type { DatosProceso, ElementoCreado } from '../types/tablas'

// Procesos y áreas creados desde el sitio (migración 20261222060000): son botones creados (tipo "proceso" en la
// Matriz de Riesgos, tipo "area" en la de Aspectos) y aquí se agregan a las listas de matrices, como los fijos:
//   proceso <id> → riesgos en la vista 'proceso_<id>' y oportunidades en 'oportunidades_proceso_<id>', con
//                  proceso = 'proceso_<id>' en sus registros;
//   area <id>    → aspectos en la vista 'aspectos_area_<id>', con area = 'area_<id>'.
// La clave no depende del nombre: renombrar el botón no separa los registros de su matriz.

export const vistaProceso = (id: number): MatrizRiesgos => `proceso_${id}`
export const vistaArea = (id: number): MatrizAspectos => `aspectos_area_${id}`

// "Datos del proceso / del área" arriba de la tabla (solo editores): quién abre la ventana lo fija App
let abrirDatos: (id: number) => void = () => {}
export const alEditarDatos = (f: (id: number) => void) => {
  abrirDatos = f
}

// Arriba de la tabla, para editores: el botón de sus datos y lo que ya tenía el módulo (p. ej. los pendientes)
function conDatos<R extends Registro, I, B, C>(m: Modulo<R, I, B, C>, id: number, tipo: 'proceso' | 'area'): Modulo<R, I, B, C> {
  return {
    ...m,
    panel: (cat, ctx) => (
      <>
        {ctx.editable && <AccionesProceso tipo={tipo} onAbrir={() => abrirDatos(id)} />}
        {m.panel?.(cat, ctx)}
      </>
    ),
  }
}

// Lo ya armado, por vista y datos: un módulo nuevo hace que su tabla recargue, así que solo se rehace si cambian
const armados = new Map<string, { firma: string; def: unknown }>()
function armado<T>(vista: string, firma: string, crear: () => T): T {
  const antes = armados.get(vista)
  if (antes && antes.firma === firma) return antes.def as T
  const def = crear()
  armados.set(vista, { firma, def })
  return def
}

const procesosDeArea = (lista: string[]): AreaAspectos['procesos'] =>
  lista.length === 1 ? { fijo: lista[0] } : lista.length <= 3 ? { opciones: lista } : { lista }

// Quita los creados de antes y agrega los de ahora (las áreas primero: Oportunidades busca el área de su proceso)
export function registrarCreados(elementos: ElementoCreado[], datos: Map<number, DatosProceso>) {
  for (const lista of [MATRICES_RIESGOS, MATRICES_OPORTUNIDADES, MATRICES_ASPECTOS] as Record<string, { creado?: boolean }>[])
    for (const [clave, def] of Object.entries(lista)) if (def.creado) delete lista[clave]

  for (const e of elementos.filter((x) => x.tipo === 'area')) {
    const d = datos.get(e.id) ?? { procesos: [], actividades: [], procesoRiesgos: null }
    const vista = vistaArea(e.id)
    MATRICES_ASPECTOS[vista] = armado(vista, JSON.stringify([e.nombre, d]), () => {
      const area: AreaAspectos = {
        clave: `area_${e.id}`,
        procesos: procesosDeArea(d.procesos),
        actividades: d.actividades as ActividadCatalogo[],
        procesoRiesgos: d.procesoRiesgos,
      }
      const def = matrizAspectos(e.nombre, area)
      return { ...def, modulo: conDatos(crearModuloAspectos(area), e.id, 'area'), creado: true }
    })
  }

  for (const e of elementos.filter((x) => x.tipo === 'proceso')) {
    const d = datos.get(e.id) ?? { procesos: [], actividades: [], procesoRiesgos: null }
    const vista = vistaProceso(e.id)
    const proceso = `proceso_${e.id}`
    MATRICES_RIESGOS[vista] = armado(vista, JSON.stringify([e.nombre, d.actividades]), () => {
      const def = matriz(e.nombre, proceso, d.actividades as string[])
      return { ...def, modulo: conDatos(def.modulo, e.id, 'proceso'), creado: true }
    })
    // Su evaluación de oportunidades cambia si cambia el área que lo relaciona
    const area = Object.values(MATRICES_ASPECTOS).find((m) => m.procesoRiesgos === proceso)?.area ?? null
    const vistaOp: MatrizOportunidades = `oportunidades_${vista}`
    MATRICES_OPORTUNIDADES[vistaOp] = armado(vistaOp, JSON.stringify([e.nombre, area]), () => ({
      ...oportunidadesDe(e.nombre, proceso),
      creado: true,
    }))
  }
}
