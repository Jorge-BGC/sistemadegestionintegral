import RegistroMaterializaciones from '../RegistroMaterializaciones/RegistroMaterializaciones'
import { borrarMaterializacion, registrarMaterializacion } from '../../services/aspectos'
import { formatoFecha } from '../../utils/fecha'
import type { Materializacion } from '../../types/aspectos'
import './MaterializacionAspecto.css'

type Props = {
  aspectoId: number
  // Riesgo relacionado con el aspecto: registrar una materialización también cuenta como su ocurrencia
  riesgoId: number | null
  materializaciones: Materializacion[]
  // Solo los editores registran o borran materializaciones; todos ven el registro
  editable: boolean
  // Tras registrar o borrar: la base recalculó la frecuencia, hay que volver a leer
  onCambio: () => void
}

// Columna N. de aspectos: el número, "¿Se materializó?" y el registro desplegable de materializaciones
function MaterializacionAspecto({ aspectoId, riesgoId, materializaciones, editable, onCambio }: Props) {
  return (
    <RegistroMaterializaciones
      tituloLista={`Materializaciones del aspecto N. ${aspectoId}`}
      encabezado={<span className="materializacion-numero">{aspectoId}</span>}
      elementos={materializaciones.map((m) => ({
        clave: String(m.id),
        fecha: m.fecha,
        nota: m.nota,
        autor: m.registrado_por,
        borrar: () => borrarMaterializacion(m.id),
      }))}
      editable={editable}
      explicacion={
        <>
          <p>
            Se registrará que el <b>aspecto N. {aspectoId}</b> se materializó. La frecuencia (F) se recalculará con
            las materializaciones de los últimos 12 meses.
          </p>
          {riesgoId !== null && (
            <p className="materializacion-aviso">
              También cuenta como ocurrencia del <b>riesgo N. {riesgoId}</b>: su probabilidad pasa a 5 hasta que se
              cierren sus acciones, su efectividad cambia (“En Proceso”, o “No Efectivo” si ya tenía folio) y en
              su matriz queda pendiente actualizar las acciones y el folio.
            </p>
          )}
        </>
      }
      mensajeBorrar={(fecha) =>
        `¿Borrar el registro del ${formatoFecha(fecha)}? ${
          riesgoId !== null
            ? `La frecuencia y la probabilidad del riesgo N. ${riesgoId} se recalcularán sin él.`
            : 'La frecuencia se recalculará sin él.'
        }`
      }
      onRegistrar={(fecha, nota) => registrarMaterializacion(aspectoId, fecha, nota)}
      onCambio={onCambio}
    />
  )
}

export default MaterializacionAspecto
