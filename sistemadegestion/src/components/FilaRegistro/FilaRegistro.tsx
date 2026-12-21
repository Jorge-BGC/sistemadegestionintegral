import { isValidElement } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import BotonIcono from '../BotonIcono/BotonIcono'
import CeldaAcciones from '../CeldaAcciones/CeldaAcciones'
import ListaItems from '../ListaItems/ListaItems'
import TextoLargo from '../TextoLargo/TextoLargo'
import type { Columna, Registro } from '../../types/registros'
import './FilaRegistro.css'

type Props<R extends Registro, B, C> = {
  registro: R
  columnas: Columna<R, B, C>[]
  cat: C
  nombre: string
  editable: boolean
  onRecargar: () => void
  bloqueada: boolean
  onEditar: (r: R) => void
  onBorrar: (r: R) => void
  onHistorial?: (r: R) => void
  // Fila con cambios recientes: su color y el texto al pasar el puntero
  resaltado?: { color: string; titulo: string }
  // No cumple la búsqueda o los filtros: sigue en la tabla (para leer lo que muestra) pero no se ve
  oculta?: boolean
  // Columnas que quien mira decidió no ver (por su lugar): siguen en la fila, ocultas, para leer lo que muestran
  columnasOcultas?: Set<number>
}

// Desde cuántos caracteres un texto puede no caber en cinco renglones (si cabe, no se nota ningún cambio)
const LARGO = 150

// Textos y listas largos: con "Ver más". Lo demás (niveles, botones, ventanas) se muestra tal cual
function recortable(contenido: ReactNode) {
  if (typeof contenido === 'string' && contenido.length > LARGO) return <TextoLargo>{contenido}</TextoLargo>
  if (isValidElement<{ items: string[] }>(contenido) && contenido.type === ListaItems) {
    const { items } = contenido.props
    if (items.length > 4 || items.join('').length > LARGO) return <TextoLargo>{contenido}</TextoLargo>
  }
  return contenido
}

function FilaRegistro<R extends Registro, B, C>({
  registro,
  columnas,
  cat,
  nombre,
  editable,
  onRecargar,
  bloqueada,
  onEditar,
  onBorrar,
  onHistorial,
  resaltado,
  oculta,
  columnasOcultas,
}: Props<R, B, C>) {
  return (
    <tr
      data-id={registro.id}
      hidden={oculta}
      className={resaltado ? 'fila-registro con-cambios' : 'fila-registro'}
      style={resaltado ? ({ '--resaltado': resaltado.color } as CSSProperties) : undefined}
      title={resaltado?.titulo}
    >
      {columnas.map((col, i) => (
        <td key={col.titulo} className={col.className} hidden={columnasOcultas?.has(i)}>
          {recortable(col.ver(registro, cat, { editable, recargar: onRecargar }))}
        </td>
      ))}
      {editable && (
        <CeldaAcciones>
          {onHistorial && (
            <BotonIcono
              icono="reloj"
              titulo="Historial"
              etiqueta={`Historial de ${nombre} ${registro.id}`}
              disabled={bloqueada}
              onClick={() => onHistorial(registro)}
            />
          )}
          <BotonIcono
            icono="editar"
            titulo="Editar"
            etiqueta={`Editar ${nombre} ${registro.id}`}
            disabled={bloqueada}
            onClick={() => onEditar(registro)}
          />
          <BotonIcono
            icono="borrar"
            titulo="Borrar"
            etiqueta={`Borrar ${nombre} ${registro.id}`}
            variante="borrar"
            disabled={bloqueada}
            onClick={() => onBorrar(registro)}
          />
        </CeldaAcciones>
      )}
    </tr>
  )
}

export default FilaRegistro
