import { useEffect, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import Encabezado from '../Encabezado/Encabezado'
import { leerPendientesTodos } from '../../services/riesgos'
import type { PendienteConRiesgo } from '../../types/riesgos'
import { formatoFecha } from '../../utils/fecha'
import './PendientesProcesos.css'

type Props = {
  // Procesos en el orden del menú, con cómo abrir su matriz
  procesos: { proceso: string; titulo: string; onAbrir: () => void }[]
  onVolver: () => void
}

// Pendientes de la Matriz de Riesgos de todos los procesos en una sola pantalla (solo editores): los mismos que
// aparecen arriba de cada matriz, agrupados por proceso, con un botón para abrir su matriz y resolverlos
function PendientesProcesos({ procesos, onVolver }: Props) {
  const [pendientes, setPendientes] = useState<PendienteConRiesgo[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    leerPendientesTodos()
      .then((p) => vigente && setPendientes(p))
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [])

  // Por proceso (en el orden del menú) y, dentro, por riesgo
  const grupos = new Map<string, Map<number, PendienteConRiesgo[]>>()
  for (const p of pendientes ?? []) {
    const riesgos = grupos.get(p.proceso) ?? new Map<number, PendienteConRiesgo[]>()
    riesgos.set(p.riesgo_id, [...(riesgos.get(p.riesgo_id) ?? []), p])
    grupos.set(p.proceso, riesgos)
  }
  const orden = [...procesos.map((p) => p.proceso), ...[...grupos.keys()].filter((p) => !procesos.some((q) => q.proceso === p))]
  const conPendientes = orden.filter((p) => grupos.has(p))
  const totalRiesgos = [...grupos.values()].reduce((n, r) => n + r.size, 0)

  return (
    <main className="dashboard pendientes-procesos">
      <Encabezado titulo="Pendientes" inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />} />
      <p className="pendientes-procesos-contexto">
        Riesgos que se materializaron y necesitan actualizar sus acciones y su folio, de todos los procesos. Solo los
        ven los editores. Cada uno se marca como hecho al actualizar el folio del riesgo en su matriz.
      </p>

      {error && <Alerta>No se pudieron cargar los pendientes — {error}</Alerta>}
      {!error && !pendientes && <p className="pendientes-procesos-vacio">Cargando…</p>}
      {pendientes && conPendientes.length === 0 && (
        <p className="pendientes-procesos-vacio">No hay pendientes en ningún proceso.</p>
      )}

      {conPendientes.length > 0 && (
        <p className="pendientes-procesos-resumen" role="status">
          {totalRiesgos === 1 ? '1 riesgo' : `${totalRiesgos} riesgos`} con pendientes en{' '}
          {conPendientes.length === 1 ? '1 proceso' : `${conPendientes.length} procesos`}.
        </p>
      )}

      <div className="pendientes-procesos-lista">
        {conPendientes.map((proceso) => {
          const riesgos = grupos.get(proceso)!
          const matriz = procesos.find((p) => p.proceso === proceso)
          return (
            <section key={proceso} className="pendientes-procesos-grupo" aria-label={`Pendientes de ${proceso}`}>
              <header>
                <h2>{matriz?.titulo ?? proceso}</h2>
                <span className="pendientes-procesos-total">{riesgos.size}</span>
                {matriz && (
                  <button type="button" className="pendientes-procesos-abrir" onClick={matriz.onAbrir}>
                    Abrir la matriz
                  </button>
                )}
              </header>
              <ul>
                {[...riesgos].map(([riesgo, lista]) => (
                  <li key={riesgo}>
                    <span className="pendientes-procesos-casilla" aria-hidden="true" />
                    <div>
                      <b>Actualizar las Acciones y el Folio del Riesgo N. {riesgo}</b>
                      {lista[0].evento && <span className="pendientes-procesos-evento"> · {lista[0].evento}</span>}
                      <ul className="pendientes-procesos-motivos">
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
        })}
      </div>
    </main>
  )
}

export default PendientesProcesos
