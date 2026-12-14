import Icono from '../Icono/Icono'
import TablaEscala from '../TablaEscala/TablaEscala'
import { idNuevo, renglones } from '../../utils/criterios'
import type { NivelEscalaBorrador } from '../../types/criterios'
import './EditorEscala.css'

type Props = {
  // "Severidad"
  titulo: string
  // De menor a mayor; el número de cada nivel es su posición
  niveles: NivelEscalaBorrador[]
  // Cuántos niveles puede haber y qué tan largo es su nombre
  maximo?: number
  largo?: number
  onCambio: ((niveles: NivelEscalaBorrador[]) => void) | null
}

const MINIMO = 2

const nuevo = (): NivelEscalaBorrador => ({ id: idNuevo(), origen: null, nombre: '', descripcion: '', regla: '' })

// Escala de un eje: en lectura, la tabla de siempre; al editar, nombre y descripción de cada nivel, y
// agregar, insertar o quitar niveles (los registros conservan su nivel aunque cambie su número)
function EditorEscala({ titulo, niveles, maximo = 10, largo = 60, onCambio }: Props) {
  if (!onCambio) {
    return (
      <TablaEscala
        escala={niveles.map((n, i) => ({ numero: i + 1, valor: `${i + 1}: ${n.nombre}`, descripcion: n.descripcion }))}
      />
    )
  }

  const cambiar = (i: number, cambio: Partial<NivelEscalaBorrador>) =>
    onCambio(niveles.map((n, j) => (j === i ? { ...n, ...cambio } : n)))
  // Inserta un nivel nuevo en la posición i (0 = el más bajo)
  const insertar = (i: number) => onCambio([...niveles.slice(0, i), nuevo(), ...niveles.slice(i)])
  const quitar = (i: number) => onCambio(niveles.filter((_, j) => j !== i))
  const puedeAgregar = niveles.length < maximo

  return (
    <>
      {puedeAgregar && (
        <button type="button" className="editor-escala-agregar" onClick={() => insertar(0)}>
          <Icono nombre="mas" />
          Agregar un nivel más bajo
        </button>
      )}
      <table className="editor-escala">
        <thead>
          <tr>
            <th>Nivel</th>
            <th>Descripción</th>
            <th>
              <span className="editor-escala-oculto">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {niveles.map((n, i) => {
            const nombre = n.nombre.trim() || `nivel ${i + 1}`
            return (
              <tr key={n.id} className={n.origen === null ? 'nuevo' : undefined}>
                <td className="editor-escala-nivel">
                  <span className="editor-escala-numero">{i + 1}</span>
                  <input
                    value={n.nombre}
                    maxLength={largo}
                    placeholder="Nombre"
                    aria-label={`Nombre del nivel ${i + 1} de ${titulo}`}
                    onChange={(e) => cambiar(i, { nombre: e.target.value })}
                  />
                  {n.origen === null && <small>Nuevo</small>}
                </td>
                <td>
                  <textarea
                    value={n.descripcion}
                    rows={renglones(n.descripcion, 3, 45)}
                    placeholder="Qué significa este nivel"
                    aria-label={`Descripción de ${nombre}`}
                    onChange={(e) => cambiar(i, { descripcion: e.target.value })}
                  />
                </td>
                <td className="editor-escala-acciones">
                  {puedeAgregar && (
                    <button
                      type="button"
                      title={
                        i === niveles.length - 1
                          ? `Agregar un nivel después del ${i + 1}`
                          : `Insertar un nivel entre el ${i + 1} y el ${i + 2}`
                      }
                      aria-label={
                        i === niveles.length - 1
                          ? `Agregar un nivel después del ${i + 1}`
                          : `Insertar un nivel entre el ${i + 1} y el ${i + 2}`
                      }
                      onClick={() => insertar(i + 1)}
                    >
                      <Icono nombre="mas" />
                    </button>
                  )}
                  {niveles.length > MINIMO && (
                    <button
                      type="button"
                      className="quitar"
                      title={`Quitar ${nombre}`}
                      aria-label={`Quitar ${nombre}`}
                      onClick={() => quitar(i)}
                    >
                      <Icono nombre="borrar" />
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

export default EditorEscala
