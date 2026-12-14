import Icono from '../Icono/Icono'
import { opcionNueva } from '../../utils/disenoTabla'
import type { OpcionBorrador } from '../../types/tablas'
import './EditorOpciones.css'

type Props = {
  // Nombre de la columna (lectores de pantalla)
  nombre: string
  opciones: OpcionBorrador[]
  onCambio: (opciones: OpcionBorrador[]) => void
}

const MINIMO = 2
const MAXIMO = 50

// Opciones de una columna de lista: nombre, qué significa (se ve con el botón "i" al capturar) y orden
function EditorOpciones({ nombre, opciones, onCambio }: Props) {
  const cambiar = (i: number, parte: Partial<OpcionBorrador>) =>
    onCambio(opciones.map((o, j) => (j === i ? { ...o, ...parte } : o)))
  const mover = (i: number, paso: number) => {
    const lista = [...opciones]
    const [o] = lista.splice(i, 1)
    lista.splice(i + paso, 0, o)
    onCambio(lista)
  }
  // Pegar una lista (un renglón por opción) llena esta opción y agrega las demás
  const pegar = (i: number, texto: string) => {
    const [primera, ...resto] = texto
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
    onCambio(
      [
        ...opciones.slice(0, i),
        { ...opciones[i], nombre: primera },
        ...resto.map((t) => opcionNueva(t)),
        // Los renglones vacíos que seguían sobran
        ...opciones.slice(i + 1).filter((o) => o.nombre.trim() || o.origen !== null),
      ].slice(0, MAXIMO),
    )
  }

  return (
    <div className="editor-opciones">
      <ol>
        {opciones.map((o, i) => {
          const texto = o.nombre.trim() || `opción ${i + 1}`
          return (
            <li key={o.id}>
              <input
                className="editor-opciones-nombre"
                value={o.nombre}
                maxLength={80}
                placeholder={`Opción ${i + 1}`}
                aria-label={`Opción ${i + 1} de ${nombre}`}
                onChange={(e) => cambiar(i, { nombre: e.target.value })}
                onPaste={(e) => {
                  const t = e.clipboardData.getData('text')
                  if (!/\S\s*\n\s*\S/.test(t)) return
                  e.preventDefault()
                  pegar(i, t)
                }}
              />
              <input
                className="editor-opciones-descripcion"
                value={o.descripcion}
                maxLength={500}
                placeholder="Qué significa (opcional)"
                aria-label={`Qué significa ${texto}`}
                onChange={(e) => cambiar(i, { descripcion: e.target.value })}
              />
              <span className="editor-opciones-botones">
                <button
                  type="button"
                  title={`Subir ${texto}`}
                  aria-label={`Subir ${texto}`}
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                >
                  <Icono nombre="arriba" />
                </button>
                <button
                  type="button"
                  className="abajo"
                  title={`Bajar ${texto}`}
                  aria-label={`Bajar ${texto}`}
                  disabled={i === opciones.length - 1}
                  onClick={() => mover(i, 1)}
                >
                  <Icono nombre="arriba" />
                </button>
                <button
                  type="button"
                  className="quitar"
                  title={`Quitar ${texto}`}
                  aria-label={`Quitar ${texto}`}
                  disabled={opciones.length <= MINIMO}
                  onClick={() => onCambio(opciones.filter((_, j) => j !== i))}
                >
                  <Icono nombre="borrar" />
                </button>
              </span>
            </li>
          )
        })}
      </ol>
      <div className="editor-opciones-pie">
        {opciones.length < MAXIMO && (
          <button type="button" onClick={() => onCambio([...opciones, opcionNueva()])}>
            <Icono nombre="mas" />
            Agregar opción
          </button>
        )}
        <small>
          Puedes pegar una lista, una opción por renglón. Lo que signifique cada una se verá con el botón “i” al
          capturar.
        </small>
      </div>
    </div>
  )
}

export default EditorOpciones
