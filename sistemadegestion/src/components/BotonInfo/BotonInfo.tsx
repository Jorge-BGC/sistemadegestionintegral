import Icono from '../Icono/Icono'
import './BotonInfo.css'

type Props = {
  // Texto para lectores de pantalla y al pasar el puntero
  etiqueta: string
  onClick: () => void
  // Relleno: ya hay algo guardado detrás del botón (p. ej. un comentario escrito)
  marcado?: boolean
}

// Botón redondo "i" que abre información adicional en un modal
function BotonInfo({ etiqueta, onClick, marcado }: Props) {
  return (
    <button
      type="button"
      className={marcado ? 'boton-info marcado' : 'boton-info'}
      onClick={onClick}
      title={etiqueta}
      aria-label={etiqueta}
    >
      <Icono nombre="info" />
    </button>
  )
}

export default BotonInfo
