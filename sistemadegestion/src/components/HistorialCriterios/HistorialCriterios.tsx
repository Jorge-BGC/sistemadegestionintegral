import type { CambioCriterio } from '../../types/criterios'
import { deshacibles } from '../../utils/deshacerCriterio'
import { usuarioDe } from '../../utils/usuario'
import './HistorialCriterios.css'

type Props = {
  cambios: CambioCriterio[]
  // "matriz:riesgos" → "Matriz de cálculo"
  nombre: (criterio: string) => string
  // «Volver a como estaba» en el último cambio de cada parte; null mientras se edita
  onDeshacer?: ((c: CambioCriterio) => void) | null
}

const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

// Últimos cambios de criterios: qué se cambió, quién y cuándo (solo lo ven los editores). El último cambio de
// cada parte se puede regresar: carga cómo estaba para revisarlo y guardarlo
function HistorialCriterios({ cambios, nombre, onDeshacer }: Props) {
  if (cambios.length === 0) return <p className="historial-criterios-vacio">Todavía no hay cambios registrados.</p>
  const regresables = onDeshacer ? deshacibles(cambios) : new Set<number>()
  return (
    <ul className="historial-criterios">
      {cambios.map((c) => (
        <li key={c.id}>
          <span className="historial-criterios-que">{nombre(c.criterio)}</span>
          <span>{c.usuario ? usuarioDe(c.usuario) : 'Sin usuario'}</span>
          <time dateTime={c.fecha}>{fechaHora(c.fecha)}</time>
          <span className="historial-criterios-accion">
            {onDeshacer && regresables.has(c.id) && (
              <button
                type="button"
                title="Carga cómo estaba antes de este cambio para revisarlo; nada se guarda hasta que pulses Guardar"
                onClick={() => onDeshacer(c)}
              >
                Volver a como estaba
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default HistorialCriterios
