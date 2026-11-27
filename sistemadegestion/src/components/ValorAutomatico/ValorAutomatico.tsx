import type { ReactNode } from 'react'
import './ValorAutomatico.css'

type Props = {
  // El valor tal como se muestra: "5: Casi Seguro", "2: Ocasional"
  children: ReactNode
  // Debajo del valor: "Automática · ocurrió 25/11/2026"
  detalle: string
  // Al pasar el puntero: cómo se calcula
  explicacion: string
}

// Valor que calcula la base de datos (probabilidad por ocurrencia, frecuencia por materializaciones)
function ValorAutomatico({ children, detalle, explicacion }: Props) {
  return (
    <div className="valor-automatico" title={explicacion}>
      <span>{children}</span>
      <small>{detalle}</small>
    </div>
  )
}

export default ValorAutomatico
