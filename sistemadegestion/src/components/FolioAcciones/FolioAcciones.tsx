import { useState } from 'react'
import Confirmacion from '../Confirmacion/Confirmacion'
import { cerrarAccionesRiesgo } from '../../services/riesgos'
import { accionesCerradas, folioValido, puedeCerrarAcciones } from '../../utils/acciones'
import { formatoFecha } from '../../utils/fecha'
import type { Riesgo } from '../../types/riesgos'
import './FolioAcciones.css'

type Props = {
  riesgo: Pick<Riesgo, 'id' | 'folio' | 'acciones_cerradas' | 'fecha_ocurrencia'>
  // Solo los editores cierran acciones; todos ven el estado
  editable: boolean
  // Tras cerrar: la base recalculó la probabilidad, hay que volver a leer
  onCambio: () => void
}

// Columna Folio de riesgos: el folio, si sus acciones están abiertas o cerradas y "¿Cerrar acciones?"
function FolioAcciones({ riesgo, editable, onCambio }: Props) {
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const conFolio = folioValido(riesgo.folio)
  const cerradas = accionesCerradas(riesgo)

  async function cerrar() {
    setConfirmando(false)
    setError(null)
    try {
      await cerrarAccionesRiesgo(riesgo.id)
      onCambio()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="folio-acciones">
      <span className="folio-acciones-folio">{riesgo.folio}</span>

      {conFolio && cerradas && riesgo.acciones_cerradas && (
        <span className="folio-acciones-estado cerradas">Cerradas el {formatoFecha(riesgo.acciones_cerradas)}</span>
      )}
      {conFolio && !cerradas && <span className="folio-acciones-estado abiertas">Acciones abiertas</span>}

      {editable && puedeCerrarAcciones(riesgo) && (
        <label className="folio-acciones-pregunta">
          ¿Cerrar acciones?
          {/* Marcada solo mientras se confirma, como "¿Se materializó?" */}
          <input
            type="checkbox"
            checked={confirmando}
            onChange={() => {
              setError(null)
              setConfirmando(true)
            }}
          />
        </label>
      )}

      {error && <p className="folio-acciones-error">{error}</p>}

      {confirmando && (
        <Confirmacion
          titulo="Cerrar acciones"
          mensaje={`Esta acción validará que las acciones del folio ${riesgo.folio.trim()} han sido cerradas. A partir de hoy la probabilidad del riesgo N. ${riesgo.id} empezará a bajar sola con el tiempo.`}
          confirmar="Aceptar"
          onConfirmar={cerrar}
          onCancelar={() => setConfirmando(false)}
        />
      )}
    </div>
  )
}

export default FolioAcciones
