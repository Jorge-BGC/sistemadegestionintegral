import RegistroMaterializaciones from '../RegistroMaterializaciones/RegistroMaterializaciones'
import { borrarMaterializacionRiesgo, registrarMaterializacionRiesgo } from '../../services/riesgos'
import { folioValido } from '../../utils/acciones'
import { formatoFecha } from '../../utils/fecha'
import type { OcurrenciaRiesgo } from '../../types/riesgos'
import './RecurrenciaRiesgo.css'

type Props = {
  riesgoId: number
  // Folio actual del riesgo: decide si una nueva materialización deja la efectividad en "No Efectivo"
  folio: string
  // Todas las ocurrencias del riesgo: directas y de aspectos ambientales relacionados
  ocurrencias: OcurrenciaRiesgo[]
  editable: boolean
  // Tras registrar o borrar: la base recalculó la probabilidad, hay que volver a leer
  onCambio: () => void
}

// Columna Recurrencia: cuántas veces se ha materializado el riesgo (todas las fuentes),
// "¿Se materializó?" para registrarlo directamente y el registro desplegable
function RecurrenciaRiesgo({ riesgoId, folio, ocurrencias, editable, onCambio }: Props) {
  const n = ocurrencias.length
  const conFolio = folioValido(folio)
  return (
    <RegistroMaterializaciones
      tituloLista={`Materializaciones del riesgo N. ${riesgoId}`}
      encabezado={
        <span className="recurrencia-contador" title={`Se ha materializado ${n} ${n === 1 ? 'vez' : 'veces'}`}>
          {n}
        </span>
      }
      elementos={ocurrencias.map((o) => ({
        clave: o.clave,
        fecha: o.fecha,
        nota: o.nota,
        autor: o.autor,
        origen: o.origen ?? undefined,
        // Solo las directas se borran aquí; las de aspectos se borran en la matriz de aspectos
        borrar: o.directaId !== null ? () => borrarMaterializacionRiesgo(o.directaId!) : undefined,
      }))}
      editable={editable}
      explicacion={
        <>
          <p>
            Se registrará que el <b>riesgo N. {riesgoId}</b> se materializó. La recurrencia sube en 1.
          </p>
          <p className="materializacion-aviso">
            La probabilidad pasa a 5 y se queda así hasta que se cierren las acciones (“¿Cerrar acciones?” en la
            columna Folio); desde ese día baja sola con el tiempo.
          </p>
        </>
      }
      mensajeBorrar={(fecha) =>
        `¿Borrar el registro del ${formatoFecha(fecha)}? La recurrencia baja en 1 y la probabilidad se recalculará sin él.`
      }
      ayudaFolio={
        conFolio ? (
          <>
            El riesgo ya tiene el folio <b>{folio.trim()}</b>. Escribe uno nuevo para reemplazarlo (la efectividad
            queda “En Proceso”); si lo dejas vacío, la efectividad pasa a “No Efectivo” y queda pendiente
            actualizar las acciones y el folio.
          </>
        ) : (
          <>
            Se guarda en la columna Folio y la efectividad queda “En Proceso”. Si lo dejas vacío, queda pendiente
            actualizar las acciones y el folio.
          </>
        )
      }
      onRegistrar={(fecha, nota, nuevoFolio) => registrarMaterializacionRiesgo(riesgoId, fecha, nota, nuevoFolio)}
      onCambio={onCambio}
    />
  )
}

export default RecurrenciaRiesgo
