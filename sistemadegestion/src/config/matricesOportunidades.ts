import { MATRICES_ASPECTOS } from './aspectos'
import { MATRICES_RIESGOS, type MatrizRiesgos } from './matricesRiesgos'
import { crearModuloOportunidades } from './oportunidades'

// Evaluación de oportunidades por proceso: los mismos botones que la Matriz de Riesgos.
// Cada dashboard pone su proceso y relaciona riesgos de esa matriz de riesgos y aspectos del
// área de aspectos que apunta al mismo proceso (procesoRiesgos). Se derivan de MATRICES_RIESGOS:
// un proceso nuevo allí aparece aquí también (los creados desde el sitio, al cargar: config/procesosCreados.ts).
export const areaAspectosDe = (proceso: string) =>
  Object.values(MATRICES_ASPECTOS).find((m) => m.procesoRiesgos === proceso)?.area ?? null

export type DefMatrizOportunidades = {
  titulo: string
  proceso: string
  modulo: ReturnType<typeof crearModuloOportunidades>
  creado?: boolean
}

export type MatrizOportunidades = `oportunidades_${MatrizRiesgos}`

export const oportunidadesDe = (titulo: string, proceso: string): DefMatrizOportunidades => ({
  titulo,
  proceso,
  modulo: crearModuloOportunidades(proceso, areaAspectosDe(proceso)),
})

export const MATRICES_OPORTUNIDADES = Object.fromEntries(
  (Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((clave) => {
    const { titulo, proceso } = MATRICES_RIESGOS[clave]
    return [`oportunidades_${clave}`, oportunidadesDe(titulo, proceso)]
  }),
) as Record<MatrizOportunidades, DefMatrizOportunidades>
