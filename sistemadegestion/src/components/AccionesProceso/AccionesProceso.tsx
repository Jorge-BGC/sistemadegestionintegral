import Icono from '../Icono/Icono'
import './AccionesProceso.css'

type Props = {
  tipo: 'proceso' | 'area'
  onAbrir: () => void
}

// Arriba de la matriz de un proceso o un área creada desde el sitio (solo editores): abre sus datos
function AccionesProceso({ tipo, onAbrir }: Props) {
  return (
    <div className="acciones-proceso">
      <button type="button" className="acciones-proceso-boton" onClick={onAbrir}>
        <Icono nombre="lista" />
        {tipo === 'proceso' ? 'Datos del proceso' : 'Datos del área'}
      </button>
    </div>
  )
}

export default AccionesProceso
