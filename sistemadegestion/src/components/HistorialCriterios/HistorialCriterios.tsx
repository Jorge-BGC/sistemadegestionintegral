import type { CambioCriterio } from '../../types/criterios'
import { usuarioDe } from '../../utils/usuario'
import './HistorialCriterios.css'

type Props = {
  cambios: CambioCriterio[]
  // "matriz:riesgos" → "Matriz de cálculo"
  nombre: (criterio: string) => string
}

const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

// Últimos cambios de criterios: qué se cambió, quién y cuándo (solo lo ven los editores)
function HistorialCriterios({ cambios, nombre }: Props) {
  if (cambios.length === 0) return <p className="historial-criterios-vacio">Todavía no hay cambios registrados.</p>
  return (
    <ul className="historial-criterios">
      {cambios.map((c) => (
        <li key={c.id}>
          <span className="historial-criterios-que">{nombre(c.criterio)}</span>
          <span>{c.usuario ? usuarioDe(c.usuario) : 'Sin usuario'}</span>
          <time dateTime={c.fecha}>{fechaHora(c.fecha)}</time>
        </li>
      ))}
    </ul>
  )
}

export default HistorialCriterios
