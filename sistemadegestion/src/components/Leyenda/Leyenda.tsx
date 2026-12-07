import { colorCss } from '../../utils/graficas'
import './Leyenda.css'

export type ElementoLeyenda = {
  etiqueta: string
  // Variable CSS ("--estado-bien") o color directo ("#ff0000")
  color: string
  // Cifra opcional junto a la etiqueta
  valor?: string | number
}

// Muestras de color con su nombre: el color nunca es la única pista
function Leyenda({ elementos }: { elementos: ElementoLeyenda[] }) {
  return (
    <ul className="leyenda">
      {elementos.map((e) => (
        <li key={e.etiqueta}>
          <span className="leyenda-muestra" style={{ background: colorCss(e.color) }} />
          {e.etiqueta}
          {e.valor !== undefined && <b>{e.valor}</b>}
        </li>
      ))}
    </ul>
  )
}

export default Leyenda
