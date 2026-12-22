import { useState } from 'react'
import type { ReactNode } from 'react'
import BotonInfo from '../BotonInfo/BotonInfo'
import Modal from '../Modal/Modal'
import TextoLargo from '../TextoLargo/TextoLargo'
import './VerComentario.css'

type Props = {
  // Lo que muestra la celda (el valor de siempre: texto, número, nivel con color…)
  texto: ReactNode
  comentario: string
  // Nombre de la columna: "Causa"
  etiqueta: string
}

// Desde cuántos caracteres el texto puede no caber en cinco renglones (el mismo criterio que FilaRegistro)
const LARGO = 150

// Celda con comentario: el valor y, a un lado, el botón "i" que abre el comentario. El botón no es texto de la
// celda: la búsqueda, los filtros, el orden y Excel solo leen el valor. Al imprimir, el botón no sale. El comentario
// va también en data-comentario: el Respaldo en Excel lo toma de ahí y lo pone como nota de la celda.
function VerComentario({ texto, comentario, etiqueta }: Props) {
  const [abierto, setAbierto] = useState(false)

  return (
    <div className="ver-comentario" data-comentario={comentario}>
      <div className="ver-comentario-texto">{typeof texto === 'string' && texto.length > LARGO ? <TextoLargo>{texto}</TextoLargo> : texto}</div>
      <BotonInfo etiqueta={`Comentario de ${etiqueta}`} onClick={() => setAbierto(true)} />
      {abierto && (
        <Modal titulo={`Comentario: ${etiqueta}`} onCerrar={() => setAbierto(false)} ancho={520}>
          <p className="ver-comentario-valor">{texto}</p>
          <p className="ver-comentario-nota">{comentario}</p>
        </Modal>
      )}
    </div>
  )
}

export default VerComentario
