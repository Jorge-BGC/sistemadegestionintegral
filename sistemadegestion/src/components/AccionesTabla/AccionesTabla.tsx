import { useState } from 'react'
import Alerta from '../Alerta/Alerta'
import Confirmacion from '../Confirmacion/Confirmacion'
import Icono from '../Icono/Icono'
import { eliminarTabla } from '../../services/tablas'
import type { TablaPersonalizada } from '../../types/tablas'
import './AccionesTabla.css'

type Props = {
  tabla: TablaPersonalizada
  editable: boolean
  // Tras eliminarla: volver a la portada y quitar su botón
  onEliminada: () => void
  // Abre "Editar estructura"
  onEditar: () => void
  // Abre la Información Visual de la tabla (para todos); sin él, la tabla no la muestra
  onInformacion?: () => void
  // Abre los criterios de evaluación (para todos): matrices de cruce, si tiene, y resaltado de cambios
  onCriterios?: () => void
}

// Arriba de una tabla creada desde el sitio: su descripción, "Información Visual", "Criterios de evaluación" y, para editores, si ya se
// publicó, "Editar estructura" y "Eliminar tabla" (la base solo lo permite si no tiene registros, ni en el
// borrador ni publicados)
function AccionesTabla({ tabla, editable, onEliminada, onEditar, onInformacion, onCriterios }: Props) {
  const [confirmando, setConfirmando] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function eliminar() {
    setConfirmando(false)
    setEliminando(true)
    setError(null)
    try {
      await eliminarTabla(tabla.id)
      onEliminada()
    } catch (e) {
      setError((e as Error).message)
      setEliminando(false)
    }
  }

  return (
    <div className="acciones-tabla">
      <div className="acciones-tabla-texto">
        {tabla.descripcion && <p>{tabla.descripcion}</p>}
        {editable && !tabla.publicada && (
          <p className="acciones-tabla-nota">Tabla nueva: los visitantes la verán cuando publiques los cambios.</p>
        )}
      </div>
      {onInformacion && (
        <button type="button" className="acciones-tabla-eliminar acciones-tabla-editar" onClick={onInformacion}>
          <Icono nombre="grafica" />
          Información Visual
        </button>
      )}
      {onCriterios && (
        <button type="button" className="acciones-tabla-eliminar acciones-tabla-editar" onClick={onCriterios}>
          <Icono nombre="info" />
          Criterios de evaluación
        </button>
      )}
      {editable && (
        <button type="button" className="acciones-tabla-eliminar acciones-tabla-editar" onClick={onEditar}>
          <Icono nombre="editar" />
          Editar estructura
        </button>
      )}
      {editable && (
        <button
          type="button"
          className="acciones-tabla-eliminar"
          disabled={eliminando}
          onClick={() => {
            setError(null)
            setConfirmando(true)
          }}
        >
          <Icono nombre="borrar" />
          {eliminando ? 'Eliminando…' : 'Eliminar tabla'}
        </button>
      )}
      {error && <Alerta>{error}</Alerta>}
      {confirmando && (
        <Confirmacion
          titulo="Eliminar tabla"
          mensaje={`Se eliminará «${tabla.nombre}» y su botón de la portada. Solo se puede si no tiene registros (ni en el borrador ni publicados). Esta acción no se puede deshacer.`}
          confirmar="Eliminar"
          peligro
          onConfirmar={eliminar}
          onCancelar={() => setConfirmando(false)}
        />
      )}
    </div>
  )
}

export default AccionesTabla
