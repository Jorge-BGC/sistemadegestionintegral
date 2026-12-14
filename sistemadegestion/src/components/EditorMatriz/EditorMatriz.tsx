import type { CSSProperties } from 'react'
import { maximoDe, nivelDeValor, numeroEscrito } from '../../utils/criterios'
import type { BorradorCriterios } from '../../types/criterios'
import './EditorMatriz.css'

type Props = {
  def: { resultado: string; ejeY: { titulo: string }; ejeX: { titulo: string } }
  borrador: Pick<BorradorCriterios, 'ejeY' | 'ejeX' | 'celdas' | 'niveles'>
  // Valor más alto de una celda (si no, uno por celda: filas × columnas)
  tope?: number
  // null: solo lectura
  onCambio: ((celdas: Record<string, string>) => void) | null
}

// Matriz de cálculo: el valor donde se cruzan las dos escalas, coloreado según el nivel en que cae.
// Al agregar niveles a una escala aparecen filas o columnas nuevas, vacías, para llenarlas.
function EditorMatriz({ def, borrador, tope, onCambio }: Props) {
  const { ejeY, ejeX, celdas, niveles } = borrador
  const maximo = tope ?? maximoDe(borrador)
  // Filas de mayor a menor (como la matriz oficial); columnas de menor a mayor
  const filas = ejeY.map((y, i) => ({ ...y, numero: i + 1 })).reverse()
  const columnas = ejeX.map((x, i) => ({ ...x, numero: i + 1 }))

  return (
    <div className="editor-matriz">
      <table>
        <caption>
          {def.ejeY.titulo} (filas) × {def.ejeX.titulo} (columnas) → valor de {def.resultado.toLowerCase()} (de 1 a{' '}
          {maximo})
        </caption>
        <thead>
          <tr>
            <th scope="col" className="editor-matriz-esquina">
              {def.ejeY.titulo[0]} \ {def.ejeX.titulo[0]}
            </th>
            {columnas.map((x) => (
              <th scope="col" key={x.id} title={x.descripcion}>
                <b>{x.numero}</b>
                <small>{x.nombre || 'Nuevo'}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((y) => (
            <tr key={y.id}>
              <th scope="row" title={y.descripcion}>
                <b>{y.numero}</b> {y.nombre || 'Nuevo'}
              </th>
              {columnas.map((x) => {
                const clave = `${y.id}|${x.id}`
                const texto = celdas[clave] ?? ''
                const valor = numeroEscrito(texto)
                const nivel = valor === null ? null : nivelDeValor(niveles, maximo, valor)
                const estilo = nivel ? ({ '--celda': nivel.color } as CSSProperties) : undefined
                const etiqueta = `${def.ejeY.titulo} ${y.numero} × ${def.ejeX.titulo} ${x.numero}`
                return (
                  <td
                    key={x.id}
                    style={estilo}
                    className={texto === '' ? 'falta' : undefined}
                    title={`${etiqueta}: ${texto || 'falta el valor'} (${nivel?.nombre ?? 'sin nivel'})`}
                  >
                    {onCambio ? (
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={maximo}
                        step={1}
                        value={texto}
                        aria-label={etiqueta}
                        onChange={(e) => onCambio({ ...celdas, [clave]: e.target.value })}
                      />
                    ) : (
                      texto
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default EditorMatriz
