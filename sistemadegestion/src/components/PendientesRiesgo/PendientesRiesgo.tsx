import { formatoFecha } from '../../utils/fecha'
import type { PendienteRiesgo } from '../../types/riesgos'
import './PendientesRiesgo.css'

type Props = {
  // Pendientes sin resolver del proceso (ordenados por riesgo)
  pendientes: PendienteRiesgo[]
}

// Lista de tareas del editor de la matriz de riesgos: riesgos que se materializaron (sobre todo desde la
// matriz de aspectos) y necesitan acciones y folio. Cada uno se resuelve al cambiar el folio del riesgo.
function PendientesRiesgo({ pendientes }: Props) {
  if (pendientes.length === 0) return null
  const porRiesgo = new Map<number, PendienteRiesgo[]>()
  for (const p of pendientes) porRiesgo.set(p.riesgo_id, [...(porRiesgo.get(p.riesgo_id) ?? []), p])

  return (
    <section className="pendientes-riesgo" aria-label="Pendientes">
      <header>
        <h2>Pendientes</h2>
        <span className="pendientes-riesgo-total">{porRiesgo.size}</span>
        <p>Solo los ven los editores. Se marcan como hechos al actualizar el folio del riesgo.</p>
      </header>
      <ul>
        {[...porRiesgo].map(([riesgo, lista]) => (
          <li key={riesgo}>
            <span className="pendientes-riesgo-casilla" aria-hidden="true" />
            <div>
              <b>Actualizar las Acciones y el Folio del Riesgo N. {riesgo}</b>
              <ul className="pendientes-riesgo-motivos">
                {lista.map((p) => (
                  <li key={p.id}>
                    {p.motivo} · registrado el {formatoFecha(p.creado.slice(0, 10))}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default PendientesRiesgo
