import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import './MoverElemento.css'

// Un menú al que se puede mover el botón: su clave, cómo se llama ("Matriz de Riesgos", "Pruebas · Ejemplo") y los
// nombres de los botones que ya tiene (para no repetirlos)
export type DestinoMover = { menu: string; nombre: string; ocupados: string[] }

type Props = {
  // El botón como se ve ("Prueba de tablas") y su nombre original (con el que se guarda)
  boton: string
  original: string
  // El menú donde está ahora
  donde: string
  destinos: DestinoMover[]
  onMover: (menu: string) => Promise<void>
  onCerrar: () => void
}

// "Mover a…" del Modo editor: pasa un botón creado (página, tabla o archivo) a otro menú, con todo lo que tiene
function MoverElemento({ boton, original, donde, destinos, onMover, onCerrar }: Props) {
  const [menu, setMenu] = useState('')
  const [moviendo, setMoviendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function mover(e: FormEvent) {
    e.preventDefault()
    const destino = destinos.find((d) => d.menu === menu)
    if (!destino) return setError('Elige a qué menú se mueve.')
    if (destino.ocupados.some((o) => o.trim().toLowerCase() === original.trim().toLowerCase()))
      return setError(`En «${destino.nombre}» ya hay un botón llamado «${original}». Renómbralo antes de moverlo.`)
    setMoviendo(true)
    setError(null)
    try {
      await onMover(menu)
    } catch (err) {
      setError(`No se pudo mover: ${(err as Error).message}`)
      setMoviendo(false)
    }
  }

  return (
    <Modal titulo="Mover botón" onCerrar={onCerrar} ancho={520}>
      <form className="mover-elemento" onSubmit={mover} noValidate>
        <p className="mover-elemento-texto">
          <b>{boton}</b> está en <b>{donde}</b>. Se mueve con todo lo que tiene (registros, archivo o botones de la
          página), su nombre, color e icono, y si está oculto. Se aplica de inmediato, también para los visitantes. En
          el menú nuevo aparece al final; con el Modo editor lo puedes reordenar.
        </p>
        <label>
          Mover a
          <select value={menu} onChange={(e) => setMenu(e.target.value)} data-autofocus>
            <option value="">Elige un menú…</option>
            {destinos.map((d) => (
              <option key={d.menu} value={d.menu}>
                {d.nombre}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="mover-elemento-error">{error}</p>}
        <footer>
          <button type="button" className="mover-elemento-cancelar" onClick={onCerrar} disabled={moviendo}>
            Cancelar
          </button>
          <button type="submit" className="mover-elemento-mover" disabled={moviendo || !menu}>
            {moviendo ? 'Moviendo…' : 'Mover'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default MoverElemento
