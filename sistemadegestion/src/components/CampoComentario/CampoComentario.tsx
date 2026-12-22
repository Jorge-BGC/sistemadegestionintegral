import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import BotonInfo from '../BotonInfo/BotonInfo'
import Modal from '../Modal/Modal'
import './CampoComentario.css'

type Props = {
  // El campo de siempre (texto, lista con sugerencias…)
  children: ReactNode
  comentario: string
  onChange: (comentario: string) => void
  // Nombre de la columna: "Causa"
  etiqueta: string
}

// Hasta cuántos caracteres (el mismo límite que la base)
const MAXIMO = 2000

// Un campo con su botón "i" para agregar un comentario mientras se llena el registro. El comentario se guarda con
// el registro (no al cerrar la ventana) y no es el valor de la celda: no cuenta para filtros ni Información Visual.
// Con comentario, el botón se ve relleno.
function CampoComentario({ children, comentario, onChange, etiqueta }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const hay = comentario.trim() !== ''

  function abrir() {
    setTexto(comentario)
    setAbierto(true)
  }

  function aceptar(e: FormEvent) {
    e.preventDefault()
    onChange(texto.trim())
    setAbierto(false)
  }

  return (
    <div className="campo-comentario">
      <div className="campo-comentario-campo">{children}</div>
      <BotonInfo
        etiqueta={hay ? `Ver o cambiar el comentario de ${etiqueta}` : `Agregar un comentario a ${etiqueta}`}
        marcado={hay}
        onClick={abrir}
      />
      {abierto && (
        <Modal titulo={`Comentario: ${etiqueta}`} onCerrar={() => setAbierto(false)} ancho={520}>
          <form className="campo-comentario-ventana" onSubmit={aceptar} noValidate>
            <label>
              Comentario sobre «{etiqueta}»
              <textarea
                value={texto}
                rows={6}
                maxLength={MAXIMO}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Aclaraciones, contexto o notas de este dato"
                data-autofocus
              />
            </label>
            <p className="campo-comentario-ayuda">
              Se guarda al guardar el registro. Aparece como un botón «i» en la celda y no cuenta para los filtros ni
              la Información Visual. {texto.length > MAXIMO - 200 && `${MAXIMO - texto.length} caracteres disponibles.`}
            </p>
            <footer>
              {hay && (
                <button
                  type="button"
                  className="campo-comentario-quitar"
                  onClick={() => {
                    onChange('')
                    setAbierto(false)
                  }}
                >
                  Quitar comentario
                </button>
              )}
              <button type="button" className="campo-comentario-cancelar" onClick={() => setAbierto(false)}>
                Cancelar
              </button>
              <button type="submit" className="campo-comentario-aceptar">
                Aceptar
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default CampoComentario
