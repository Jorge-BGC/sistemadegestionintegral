import SinValor from '../SinValor/SinValor'
import type { RiesgoRelacionable } from '../../types/aspectos'
import type { AspectoRelacionable } from '../../types/oportunidades'
import { textoAspecto } from '../../utils/relaciones'
import './RelacionOportunidad.css'

type Props = {
  riesgoId: number | null
  aspectoId: number | null
  // Riesgos y aspectos del proceso, para mostrar su nombre
  riesgos: RiesgoRelacionable[]
  aspectos: AspectoRelacionable[]
}

// Celda "Riesgo y/o Aspecto Relacionado": una línea por relación, con su número
function RelacionOportunidad({ riesgoId, aspectoId, riesgos, aspectos }: Props) {
  if (riesgoId === null && aspectoId === null) return <SinValor />
  const riesgo = riesgos.find((r) => r.id === riesgoId)
  const aspecto = aspectos.find((a) => a.id === aspectoId)
  // Puede no verse si aún no se publica o se borró
  const noDisponible = <i>no disponible en esta vista</i>

  return (
    <ul className="relacion-oportunidad">
      {riesgoId !== null && (
        <li>
          <span className="relacion-oportunidad-etiqueta">Riesgo N. {riesgoId}</span>
          <span>{riesgo ? riesgo.evento_riesgo : noDisponible}</span>
        </li>
      )}
      {aspectoId !== null && (
        <li>
          <span className="relacion-oportunidad-etiqueta aspecto">Aspecto N. {aspectoId}</span>
          <span>{aspecto ? textoAspecto(aspecto) : noDisponible}</span>
        </li>
      )}
    </ul>
  )
}

export default RelacionOportunidad
