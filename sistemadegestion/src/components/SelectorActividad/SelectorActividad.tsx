import { useState } from 'react'
import CampoBuscable from '../CampoBuscable/CampoBuscable'
import CampoSelect from '../CampoSelect/CampoSelect'
import Modal from '../Modal/Modal'
import type { ActividadCatalogo, RiesgoRelacionable } from '../../types/aspectos'
import './SelectorActividad.css'

export type ActividadElegida = {
  principal: string
  sub: string
  riesgoId: string // '' = sin riesgo relacionado
  // Cómo se relaciona el riesgo: 'Preventiva' | 'Materializado' ('' sin riesgo)
  tipoRelacion: string
}

const TIPOS_RELACION = [
  { valor: 'Preventiva', etiqueta: 'De manera preventiva' },
  { valor: 'Materializado', etiqueta: 'Porque ya se materializó' },
]

type Props = {
  actividades: ActividadCatalogo[]
  riesgos: RiesgoRelacionable[]
  // Nombre del área en la matriz de riesgos, p. ej. "Manufactura EPS"
  // null: el área no tiene matriz de riesgos y no se ofrece "Relacionar riesgo"
  areaRiesgos: string | null
  inicial: ActividadElegida
  // El aspecto ya tiene materializaciones: una relación preventiva sí afecta la probabilidad
  materializado?: boolean
  onConfirmar: (elegida: ActividadElegida) => void
  onCerrar: () => void
}

// Modal de Actividad/Evento: actividad principal → subactividad → (opcional) riesgo relacionado y cómo
function SelectorActividad({ actividades, riesgos, areaRiesgos, inicial, materializado, onConfirmar, onCerrar }: Props) {
  const [principal, setPrincipal] = useState(inicial.principal)
  const [sub, setSub] = useState(inicial.sub)
  const [riesgoId, setRiesgoId] = useState(inicial.riesgoId)
  const [tipoRelacion, setTipoRelacion] = useState(inicial.tipoRelacion)
  const [relacionar, setRelacionar] = useState(inicial.riesgoId !== '')

  const principales = [...new Set(actividades.map((a) => a.principal))]
  const subs = actividades.filter((a) => a.principal === principal).map((a) => a.sub)
  const completa = principal !== '' && sub !== ''
  // Con un riesgo elegido hay que decir cómo se relaciona
  const falta = relacionar && riesgoId !== '' && tipoRelacion === ''
  // Solo una relación "materializada" nueva (otro riesgo, o antes preventiva) marca ocurrencia hoy
  const nuevaOcurrencia =
    relacionar &&
    riesgoId !== '' &&
    tipoRelacion === 'Materializado' &&
    (riesgoId !== inicial.riesgoId || inicial.tipoRelacion !== 'Materializado')

  function elegirPrincipal(v: string) {
    setPrincipal(v)
    setSub('')
  }

  function quitarRelacion() {
    setRelacionar(false)
    setRiesgoId('')
    setTipoRelacion('')
  }

  function confirmar() {
    const conRiesgo = relacionar && riesgoId !== ''
    onConfirmar({ principal, sub, riesgoId: conRiesgo ? riesgoId : '', tipoRelacion: conRiesgo ? tipoRelacion : '' })
  }

  return (
    <Modal titulo="Actividad / Evento" onCerrar={onCerrar} ancho={820}>
      <div className="selector-actividad">
        <div className="selector-actividad-columnas">
          <label>
            <span>Actividad principal</span>
            {/* Se escribe para buscar (autocompletado) o se elige de la lista */}
            <CampoBuscable
              valor={principal}
              opciones={principales.map((p) => ({ valor: p, etiqueta: p }))}
              onChange={elegirPrincipal}
              etiqueta="Actividad principal"
              vacio="Escribe o elige una actividad"
            />
          </label>
          <label>
            <span>Subactividad</span>
            <CampoBuscable
              valor={sub}
              opciones={subs.map((s) => ({ valor: s, etiqueta: s }))}
              onChange={setSub}
              etiqueta="Subactividad"
              deshabilitado={!principal}
              vacio={principal ? 'Escribe o elige una subactividad' : 'Primero la actividad principal'}
            />
          </label>
        </div>

        {/* El texto completo, por si la subactividad es larga y el selector la recorta */}
        {completa && (
          <p className="selector-actividad-vista">
            <b>{principal}</b>: {sub}
          </p>
        )}

        {completa && !relacionar && areaRiesgos !== null && (
          <button type="button" className="selector-actividad-secundario" onClick={() => setRelacionar(true)}>
            Relacionar riesgo
          </button>
        )}

        {completa && relacionar && (
          <div className="selector-actividad-riesgo">
            <div className="selector-actividad-riesgo-titulo">
              <span>Riesgo relacionado · Matriz de Riesgos de {areaRiesgos}</span>
              <button type="button" className="selector-actividad-enlace" onClick={quitarRelacion}>
                Quitar relación
              </button>
            </div>
            {riesgos.length ? (
              <div className="selector-actividad-columnas">
                <CampoSelect
                  valor={riesgoId}
                  opciones={riesgos.map((r) => ({ valor: String(r.id), etiqueta: `N. ${r.id} — ${r.evento_riesgo}` }))}
                  onChange={setRiesgoId}
                  etiqueta="Riesgo relacionado"
                  vacio="Elige un riesgo"
                />
                <CampoSelect
                  valor={tipoRelacion}
                  opciones={TIPOS_RELACION}
                  onChange={setTipoRelacion}
                  etiqueta="¿Cómo se relaciona?"
                  deshabilitado={riesgoId === ''}
                  vacio="¿Cómo se relaciona?"
                />
              </div>
            ) : (
              <p className="selector-actividad-aviso">
                La Matriz de Riesgos de {areaRiesgos} todavía no tiene riesgos registrados.
              </p>
            )}
            {nuevaOcurrencia && (
              <p className="selector-actividad-nota">
                Al guardar, el riesgo N. {riesgoId} contará como ocurrido hoy y su probabilidad pasará a{' '}
                <b>5 (Casi Seguro)</b> hasta que se cierren sus acciones, su efectividad cambiará y en su matriz quedará
                pendiente actualizar las acciones y el folio.
              </p>
            )}
            {relacionar && riesgoId !== '' && tipoRelacion === 'Preventiva' && !materializado && (
              <p className="selector-actividad-nota preventiva">
                Relación preventiva: la probabilidad del riesgo N. {riesgoId} no cambia.
              </p>
            )}
          </div>
        )}

        <footer className="selector-actividad-pie">
          {falta && <span className="selector-actividad-falta">Elige cómo se relaciona el riesgo</span>}
          <button type="button" className="selector-actividad-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button
            type="button"
            className="selector-actividad-principal"
            disabled={!completa || falta}
            onClick={confirmar}
          >
            Confirmar
          </button>
        </footer>
      </div>
    </Modal>
  )
}

export default SelectorActividad
