import { useState } from 'react'
import CampoSelect from '../CampoSelect/CampoSelect'
import Modal from '../Modal/Modal'
import type { RiesgoRelacionable } from '../../types/aspectos'
import type { AspectoRelacionable } from '../../types/oportunidades'
import { textoAspecto } from '../../utils/relaciones'
import './SelectorRelacion.css'

export type Relacion = {
  riesgoId: string // '' = sin riesgo
  aspectoId: string // '' = sin aspecto
}

type Props = {
  // Proceso del dashboard: solo se ofrecen sus riesgos y sus aspectos
  proceso: string
  riesgos: RiesgoRelacionable[]
  aspectos: AspectoRelacionable[]
  // false: el proceso no tiene matriz de aspectos
  conAspectos: boolean
  inicial: Relacion
  onConfirmar: (relacion: Relacion) => void
  onCerrar: () => void
}

type Seccion = {
  boton: string
  titulo: string
  etiqueta: string
  elegir: string
  sinOpciones: string
  opciones: { valor: string; etiqueta: string }[]
  valor: string
  setValor: (v: string) => void
  abierta: boolean
  setAbierta: (a: boolean) => void
}

// Modal de "Riesgo y/o Aspecto Relacionado": un riesgo y/o un aspecto ambiental del mismo proceso.
// Solo deja la referencia: no cambia probabilidad, frecuencia, recurrencia ni nada del riesgo o aspecto.
function SelectorRelacion({ proceso, riesgos, aspectos, conAspectos, inicial, onConfirmar, onCerrar }: Props) {
  const [riesgoId, setRiesgoId] = useState(inicial.riesgoId)
  const [aspectoId, setAspectoId] = useState(inicial.aspectoId)
  const [conRiesgo, setConRiesgo] = useState(inicial.riesgoId !== '')
  const [conAspecto, setConAspecto] = useState(inicial.aspectoId !== '')

  const secciones: Seccion[] = [
    {
      boton: 'Relacionar riesgo',
      titulo: `Riesgo · Matriz de Riesgos de ${proceso}`,
      etiqueta: 'Riesgo relacionado',
      elegir: 'Elige un riesgo',
      sinOpciones: `La Matriz de Riesgos de ${proceso} todavía no tiene riesgos registrados.`,
      opciones: riesgos.map((r) => ({ valor: String(r.id), etiqueta: `N. ${r.id} — ${r.evento_riesgo}` })),
      valor: riesgoId,
      setValor: setRiesgoId,
      abierta: conRiesgo,
      setAbierta: setConRiesgo,
    },
    ...(conAspectos
      ? [
          {
            boton: 'Relacionar aspecto ambiental',
            titulo: `Aspecto ambiental · Matriz de Aspectos de ${proceso}`,
            etiqueta: 'Aspecto relacionado',
            elegir: 'Elige un aspecto ambiental',
            sinOpciones: `La Matriz de Aspectos de ${proceso} todavía no tiene aspectos registrados.`,
            opciones: aspectos.map((a) => ({ valor: String(a.id), etiqueta: `N. ${a.id} — ${textoAspecto(a)}` })),
            valor: aspectoId,
            setValor: setAspectoId,
            abierta: conAspecto,
            setAbierta: setConAspecto,
          },
        ]
      : []),
  ]

  function quitar(s: Seccion) {
    s.setAbierta(false)
    s.setValor('')
  }

  return (
    <Modal titulo="Riesgo y/o aspecto relacionado" onCerrar={onCerrar} ancho={760}>
      <div className="selector-relacion">
        <p className="selector-relacion-nota">
          Relacionar solo deja la referencia: no cambia la probabilidad, frecuencia, recurrencia ni ningún otro dato
          del riesgo o del aspecto.
        </p>

        {secciones.some((s) => !s.abierta) && (
          <div className="selector-relacion-botones">
            {secciones
              .filter((s) => !s.abierta)
              .map((s) => (
                <button key={s.boton} type="button" className="selector-relacion-secundario" onClick={() => s.setAbierta(true)}>
                  {s.boton}
                </button>
              ))}
          </div>
        )}

        {secciones
          .filter((s) => s.abierta)
          .map((s) => (
            <div key={s.boton} className="selector-relacion-seccion">
              <div className="selector-relacion-titulo">
                <span>{s.titulo}</span>
                <button type="button" className="selector-relacion-enlace" onClick={() => quitar(s)}>
                  Quitar relación
                </button>
              </div>
              {s.opciones.length ? (
                <>
                  <CampoSelect valor={s.valor} opciones={s.opciones} onChange={s.setValor} etiqueta={s.etiqueta} vacio={s.elegir} />
                  {/* Texto completo, por si el selector lo recorta */}
                  {s.valor && <p className="selector-relacion-vista">{s.opciones.find((o) => o.valor === s.valor)?.etiqueta}</p>}
                </>
              ) : (
                <p className="selector-relacion-aviso">{s.sinOpciones}</p>
              )}
            </div>
          ))}

        <footer className="selector-relacion-pie">
          <button type="button" className="selector-relacion-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button
            type="button"
            className="selector-relacion-principal"
            onClick={() => onConfirmar({ riesgoId: conRiesgo ? riesgoId : '', aspectoId: conAspecto ? aspectoId : '' })}
          >
            Confirmar
          </button>
        </footer>
      </div>
    </Modal>
  )
}

export default SelectorRelacion
