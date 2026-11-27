import { MATRICES_ASPECTOS } from './aspectos'
import { MATRICES_RIESGOS, type MatrizRiesgos } from './matricesRiesgos'
import { crearModuloOportunidades } from './oportunidades'

// Evaluación de oportunidades por proceso: los mismos botones que la Matriz de Riesgos.
// Cada dashboard pone su proceso y relaciona riesgos de esa matriz de riesgos y aspectos del
// área de aspectos que apunta al mismo proceso (procesoRiesgos). Se derivan de MATRICES_RIESGOS:
// un proceso nuevo allí aparece aquí también.
const areaAspectosDe = (proceso: string) =>
  Object.values(MATRICES_ASPECTOS).find((m) => m.procesoRiesgos === proceso)?.area ?? null

type MatrizOportunidadesProceso = {
  titulo: string
  proceso: string
  modulo: ReturnType<typeof crearModuloOportunidades>
}

export type MatrizOportunidades = `oportunidades_${MatrizRiesgos}`

export const MATRICES_OPORTUNIDADES = Object.fromEntries(
  (Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((clave) => {
    const { titulo, proceso } = MATRICES_RIESGOS[clave]
    const matriz: MatrizOportunidadesProceso = {
      titulo,
      proceso,
      modulo: crearModuloOportunidades(proceso, areaAspectosDe(proceso)),
    }
    return [`oportunidades_${clave}`, matriz]
  }),
) as Record<MatrizOportunidades, MatrizOportunidadesProceso>
