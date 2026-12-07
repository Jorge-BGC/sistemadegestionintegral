import type { Nivel } from '../../types/registros'
import './InsigniaNivel.css'

// Número del nivel con el color que le toca según su rango (el color viene de la base)
function InsigniaNivel({ nivel }: { nivel: Nivel }) {
  return (
    <span className="nivel" style={{ background: nivel.color }}>
      {nivel.valor}
    </span>
  )
}

export default InsigniaNivel
