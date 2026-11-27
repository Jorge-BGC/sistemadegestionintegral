import { useState } from 'react'
import Icono from '../Icono/Icono'
import RelacionOportunidad from '../RelacionOportunidad/RelacionOportunidad'
import SelectorRelacion from '../SelectorRelacion/SelectorRelacion'
import type { Relacion } from '../SelectorRelacion/SelectorRelacion'
import type { RiesgoRelacionable } from '../../types/aspectos'
import type { AspectoRelacionable } from '../../types/oportunidades'
import './CampoRelacion.css'

type Props = {
  valor: Relacion
  proceso: string
  riesgos: RiesgoRelacionable[]
  aspectos: AspectoRelacionable[]
  // false: el proceso no tiene matriz de aspectos y no se ofrece "Relacionar aspecto ambiental"
  conAspectos: boolean
  onChange: (relacion: Relacion) => void
}

// Celda en edición de "Riesgo y/o Aspecto Relacionado": lo elegido + botón que abre el selector
function CampoRelacion({ valor, proceso, riesgos, aspectos, conAspectos, onChange }: Props) {
  const [abierto, setAbierto] = useState(false)
  const vacio = valor.riesgoId === '' && valor.aspectoId === ''

  return (
    <div className="campo-relacion">
      <div className="campo-relacion-valor">
        {vacio ? (
          <span className="campo-relacion-vacio">Sin relacionar</span>
        ) : (
          <RelacionOportunidad
            riesgoId={valor.riesgoId ? Number(valor.riesgoId) : null}
            aspectoId={valor.aspectoId ? Number(valor.aspectoId) : null}
            riesgos={riesgos}
            aspectos={aspectos}
          />
        )}
      </div>
      <button
        type="button"
        className="campo-relacion-boton"
        onClick={() => setAbierto(true)}
        title="Relacionar riesgo o aspecto"
        aria-label="Relacionar riesgo o aspecto"
      >
        <Icono nombre="lista" />
      </button>
      {abierto && (
        <SelectorRelacion
          proceso={proceso}
          riesgos={riesgos}
          aspectos={aspectos}
          conAspectos={conAspectos}
          inicial={valor}
          onCerrar={() => setAbierto(false)}
          onConfirmar={(r) => {
            onChange(r)
            setAbierto(false)
          }}
        />
      )}
    </div>
  )
}

export default CampoRelacion
