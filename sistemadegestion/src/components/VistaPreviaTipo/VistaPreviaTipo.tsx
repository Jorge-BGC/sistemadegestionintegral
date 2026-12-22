import { TIPOS_COLUMNA } from '../../config/tablasPersonalizadas'
import type { TipoColumna } from '../../types/tablas'
import { convertible, vistaPrevia } from '../../utils/convertirTipo'
import './VistaPreviaTipo.css'

type Props = {
  nombre: string
  de: TipoColumna
  a: TipoColumna
  // Los valores de la columna (borrador y publicado); 'cargando' o el mensaje de error mientras no estén
  valores: unknown[] | 'cargando' | { error: string }
  // Solo si el tipo nuevo es una lista: sus opciones (como están escritas en el diseñador)
  opciones: string[]
  // Lista: agrega como opciones los valores que todavía no lo son
  onAgregarOpciones?: (faltantes: string[]) => void
}

// Cuántos valores distintos se muestran (el resumen cuenta todos)
const MOSTRAR = 40

const nombreTipo = (t: TipoColumna) => TIPOS_COLUMNA.find((x) => x.tipo === t)?.nombre ?? t

// Vista previa de cambiar el tipo de una columna guardada: cada valor distinto que tiene hoy (con cuántos
// registros lo tienen) y cómo quedará con el tipo nuevo. Los que no se pueden convertir salen en rojo y no se puede
// guardar hasta corregirlos (en la tabla) o elegir otro tipo.
function VistaPreviaTipo({ nombre, de, a, valores, opciones, onAgregarOpciones }: Props) {
  if (!convertible(de, a)) {
    return (
      <div className="vista-tipo error" role="status">
        «{nombre}» es de tipo {nombreTipo(de)}: solo se puede cambiar entre Texto, Número, Fecha, Lista de opciones y Sí
        / No.
      </div>
    )
  }
  if (valores === 'cargando') return <div className="vista-tipo">Revisando los valores de «{nombre}»…</div>
  if (!Array.isArray(valores)) return <div className="vista-tipo error">{valores.error}</div>

  const { lista, vacios, fallan, registrosConError } = vistaPrevia(valores, de, a, opciones)
  const total = valores.length
  const faltantes = a === 'opciones' ? fallan.map((f) => f.actual) : []

  return (
    <div className={`vista-tipo ${fallan.length ? 'error' : 'bien'}`}>
      <p className="vista-tipo-resumen" role="status">
        <b>
          {nombreTipo(de)} → {nombreTipo(a)}.
        </b>{' '}
        {total === 0
          ? 'La columna no tiene datos: se puede cambiar sin problema.'
          : fallan.length
            ? `${registrosConError} de ${total} ${total === 1 ? 'valor no se puede' : 'valores no se pueden'} convertir (en rojo; se cuentan el borrador y lo publicado). Corrígelos en la tabla${a === 'opciones' ? ', agrégalos como opciones' : ''} o elige otro tipo; mientras tanto no se puede guardar.`
            : `Los ${total} valores (borrador y publicado) se pueden convertir${vacios ? ` (${vacios} vacíos siguen vacíos)` : ''}. Se cambian el borrador y lo publicado.`}
      </p>
      {lista.length > 0 && (
        <table className="vista-tipo-tabla">
          <thead>
            <tr>
              <th>Valor actual</th>
              <th>Así quedará</th>
              <th title="Cuántas veces está, contando el borrador y lo publicado">Veces</th>
            </tr>
          </thead>
          <tbody>
            {[...fallan, ...lista.filter((x) => x.conversion.ok)].slice(0, MOSTRAR).map((x) => (
              <tr key={x.actual} className={x.conversion.ok ? undefined : 'falla'}>
                <td>{x.actual}</td>
                <td>{x.conversion.ok ? x.conversion.ver : `No se puede: ${x.conversion.motivo}`}</td>
                <td className="centro">{x.cuantos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {lista.length > MOSTRAR && <p className="vista-tipo-mas">y {lista.length - MOSTRAR} valores distintos más.</p>}
      {faltantes.length > 0 && onAgregarOpciones && (
        <button type="button" className="vista-tipo-agregar" onClick={() => onAgregarOpciones(faltantes)}>
          Agregar como opciones los {faltantes.length} valores que faltan
        </button>
      )}
    </div>
  )
}

export default VistaPreviaTipo
