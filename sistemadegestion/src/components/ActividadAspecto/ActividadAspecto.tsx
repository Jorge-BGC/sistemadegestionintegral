import { useState } from 'react'
import BotonInfo from '../BotonInfo/BotonInfo'
import Modal from '../Modal/Modal'
import SinValor from '../SinValor/SinValor'
import { formatoFecha } from '../../utils/fecha'
import type { RiesgoRelacionable } from '../../types/aspectos'
import './ActividadAspecto.css'

type Props = {
  principal: string
  sub: string
  riesgoId: number | null
  // "Preventiva" o "Materializado" y, si es materializado, desde cuándo
  tipoRelacion?: string | null
  // El aspecto ya tiene materializaciones: cuentan como ocurrencia aunque la relación sea preventiva
  materializado?: boolean
  fechaRelacion?: string | null
  // Riesgos del área para mostrar el nombre del relacionado
  riesgos: RiesgoRelacionable[]
}

// "Principal: sub" y, si hay riesgo relacionado, el botón "i" que lo muestra
function ActividadAspecto({ principal, sub, riesgoId, tipoRelacion, fechaRelacion, materializado, riesgos }: Props) {
  const [abierto, setAbierto] = useState(false)

  if (!principal && !sub) return <SinValor />
  const riesgo = riesgos.find((r) => r.id === riesgoId)

  return (
    <div className="actividad-aspecto">
      <span>
        {principal && <b>{principal}</b>}
        {principal && sub && ': '}
        {sub}
      </span>
      {riesgoId !== null && (
        <>
          <BotonInfo etiqueta="Ver riesgo relacionado" onClick={() => setAbierto(true)} />
          {abierto && (
            <Modal titulo="Se relaciona con este riesgo" onCerrar={() => setAbierto(false)} ancho={480}>
              <div className="actividad-aspecto-riesgo">
                <span className="actividad-aspecto-numero">N. {riesgoId}</span>
                {/* Puede no verse si el riesgo aún no se publica o se borró */}
                <p>{riesgo ? riesgo.evento_riesgo : 'Este riesgo no está disponible en esta vista.'}</p>
              </div>
              {/* "No cambia la probabilidad" sería falso si el aspecto ya se materializó */}
              {tipoRelacion && !(tipoRelacion === 'Preventiva' && materializado) && (
                <p className="actividad-aspecto-tipo">
                  {tipoRelacion === 'Materializado'
                    ? `Relacionado porque ya se materializó${fechaRelacion ? ` (${formatoFecha(fechaRelacion)})` : ''}: cuenta como ocurrencia del riesgo.`
                    : 'Relación preventiva: no cambia la probabilidad del riesgo.'}
                </p>
              )}
            </Modal>
          )}
        </>
      )}
    </div>
  )
}

export default ActividadAspecto
