import type { ReactNode } from 'react'
import { numeroEscrito, palabraMeses } from '../../utils/criterios'
import type { NivelEscalaBorrador } from '../../types/criterios'
import './ReglaAutomatica.css'

type Props = {
  tipo: 'probabilidad' | 'frecuencia'
  // Niveles de la escala calculada, de menor a mayor (cada uno lleva su regla: meses o tope)
  escala: NivelEscalaBorrador[]
  // Periodo de la frecuencia (meses)
  frecMeses: string
  onCambio: ((escala: NivelEscalaBorrador[], frecMeses: string) => void) | null
}

// Regla con que la base calcula sola la probabilidad (riesgos) o la frecuencia (aspectos), un renglón por
// nivel de la escala: si la escala gana o pierde niveles, la regla también
function ReglaAutomatica({ tipo, escala, frecMeses, onCambio }: Props) {
  const etiqueta = (i: number) => `${i + 1}: ${escala[i].nombre.trim() || 'Nuevo'}`
  // Un número de la regla: campo al editar, texto en lectura
  const campo = (i: number, descripcion: string) =>
    onCambio ? (
      <input
        type="number"
        inputMode="numeric"
        min={tipo === 'probabilidad' ? 1 : 0}
        step={1}
        value={escala[i].regla}
        aria-label={descripcion}
        className={escala[i].regla === '' ? 'falta' : undefined}
        onChange={(e) =>
          onCambio(
            escala.map((n, j) => (j === i ? { ...n, regla: e.target.value } : n)),
            frecMeses,
          )
        }
      />
    ) : (
      <b>{escala[i].regla || '—'}</b>
    )
  const valor = (i: number) => <b>{escala[i]?.regla || '—'}</b>

  let filas: [number, ReactNode][]
  let nota: ReactNode
  const ultimo = escala.length - 1

  if (tipo === 'probabilidad') {
    // De la más alta a la más baja: los meses crecen conforme baja la probabilidad
    filas = escala
      .map((n, i): [number, ReactNode] => {
        const meses = palabraMeses(n.regla)
        if (i === ultimo) {
          return [
            i,
            <>
              Desde el cierre de acciones hasta {campo(i, `Meses con probabilidad ${etiqueta(i)}`)} {meses}
            </>,
          ]
        }
        if (i === 0)
          return [
            i,
            <>
              Más de {valor(1)} {palabraMeses(escala[1]?.regla ?? '')}
            </>,
          ]
        return [
          i,
          <>
            Más de {valor(i + 1)} y hasta {campo(i, `Meses con probabilidad ${etiqueta(i)}`)} {meses}
          </>,
        ]
      })
      .reverse()
    nota = <>Mientras las acciones del riesgo estén abiertas, la probabilidad se queda en {etiqueta(ultimo)}.</>
  } else {
    filas = escala.map((n, i): [number, ReactNode] => {
      const desde = i === 0 ? 0 : (numeroEscrito(escala[i - 1].regla) ?? NaN) + 1
      const textoDesde = Number.isNaN(desde) ? '—' : desde
      if (i === ultimo) return [i, <>{textoDesde} o más</>]
      if (!onCambio && desde === 0 && numeroEscrito(n.regla) === 0) return [i, 'Ninguna en el periodo']
      return [
        i,
        <>
          De {textoDesde} a {campo(i, `Máximo de materializaciones para ${etiqueta(i)}`)}
        </>,
      ]
    })
    nota = (
      <>
        Cuenta las materializaciones de los últimos{' '}
        {onCambio ? (
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            step={1}
            value={frecMeses}
            aria-label="Periodo en meses"
            onChange={(e) => onCambio(escala, e.target.value)}
          />
        ) : (
          <b>{frecMeses}</b>
        )}{' '}
        {palabraMeses(frecMeses)}. Sin materializaciones, se usa la frecuencia capturada a mano.
      </>
    )
  }

  return (
    <div className="regla-automatica">
      <p className="regla-automatica-nota">{nota}</p>
      <table>
        <thead>
          <tr>
            <th>{tipo === 'probabilidad' ? 'Probabilidad' : 'Frecuencia'}</th>
            <th>
              {tipo === 'probabilidad' ? 'Tiempo desde el cierre de acciones' : 'Materializaciones en el periodo'}
            </th>
          </tr>
        </thead>
        <tbody>
          {filas.map(([i, regla]) => (
            <tr key={escala[i].id}>
              <td className="regla-automatica-nivel">{etiqueta(i)}</td>
              <td>{regla}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ReglaAutomatica
