import { useEffect, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import Confirmacion from '../Confirmacion/Confirmacion'
import Modal from '../Modal/Modal'
import {
  borradosRecientes,
  DIAS_RESTAURAR,
  LIMITE_MOVIMIENTOS,
  movimientos,
  restaurableHasta,
  restaurar,
} from '../../services/historial'
import type { AccionHistorial, Movimiento } from '../../services/historial'
import type { OrigenHistorial } from '../../types/registros'
import { formatoFecha } from '../../utils/fecha'
import { usuarioDe } from '../../utils/usuario'
import './HistorialRegistros.css'

type Props = {
  origen: OrigenHistorial
  // Nombre visible de cada campo de la base
  etiquetas?: Record<string, string>
  // Cómo se llama cada registro: "riesgo", "desecho"…
  nombre: string
  // Un solo registro; sin él, toda la matriz o tabla (con los borrados que se pueden restaurar)
  registroId?: number
  // Tras restaurar: recargar la tabla y avisar que hay cambios por publicar
  onRestaurado?: () => void
  onCerrar: () => void
}

const ACCIONES: Record<AccionHistorial, string> = {
  alta: 'Alta',
  cambio: 'Cambio',
  borrado: 'Borrado',
  restaurado: 'Restaurado',
}

// Campos que no dicen nada a quien lee el historial
const OCULTOS = new Set(['id', 'creado'])

const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T/

// Un valor guardado, legible: fechas en dd/mm/aaaa, Sí / No, "(vacío)"
function valor(v: unknown) {
  if (v === null || v === undefined || v === '') return <span className="historial-vacio">(vacío)</span>
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'string' && FECHA.test(v)) return formatoFecha(v)
  if (typeof v === 'string' && FECHA_HORA.test(v)) return fechaHora(v)
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

// Historial de cambios de un registro o de toda una matriz o tabla: quién, cuándo y qué cambió (antes → después).
// En toda la tabla también están los borrados de los últimos 30 días, con "Restaurar".
function HistorialRegistros({ origen, etiquetas = {}, nombre, registroId, onRestaurado, onCerrar }: Props) {
  const deTabla = registroId === undefined
  const [vista, setVista] = useState<'todos' | 'borrados'>('todos')
  const [lista, setLista] = useState<Movimiento[] | null>(null)
  // Hora de la última carga (para saber qué borrados todavía se pueden restaurar)
  const [ahora, setAhora] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [porRestaurar, setPorRestaurar] = useState<Movimiento | null>(null)
  const [restaurando, setRestaurando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    const pedir = vista === 'borrados' ? borradosRecientes(origen) : movimientos(origen, registroId)
    pedir
      .then((m) => {
        if (!vigente) return
        setLista(m)
        setAhora(Date.now())
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [origen, registroId, vista, version])

  const etiqueta = (k: string) => etiquetas[k] ?? k
  const campos = (datos: Record<string, unknown>) =>
    Object.entries(datos).filter(([k, v]) => !OCULTOS.has(k) && v !== null && v !== '')

  async function confirmarRestaurar() {
    const m = porRestaurar
    if (!m) return
    setPorRestaurar(null)
    setRestaurando(true)
    setError(null)
    try {
      await restaurar(m.id)
      setAviso(`Se restauró ${nombre} N. ${m.registroId}. Los visitantes lo verán al publicar los cambios.`)
      onRestaurado?.()
      setVersion((v) => v + 1)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setRestaurando(false)
    }
  }

  const restaurable = (m: Movimiento) =>
    deTabla && m.accion === 'borrado' && !m.restaurado && restaurableHasta(m).getTime() > ahora

  function cambiar(v: 'todos' | 'borrados') {
    setVista(v)
    setLista(null)
    setAviso(null)
  }

  const titulo = deTabla ? 'Historial de cambios' : `Historial de ${nombre} N. ${registroId}`

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} ancho={760}>
      <div className="historial">
        {deTabla && (
          <div className="historial-pestanas" role="tablist">
            <button type="button" role="tab" aria-selected={vista === 'todos'} onClick={() => cambiar('todos')}>
              Todos los movimientos
            </button>
            <button type="button" role="tab" aria-selected={vista === 'borrados'} onClick={() => cambiar('borrados')}>
              Borrados (se pueden restaurar)
            </button>
          </div>
        )}
        <p className="historial-ayuda">
          {vista === 'borrados'
            ? `Los borrados de los últimos ${DIAS_RESTAURAR} días. Al restaurar, el registro vuelve con su mismo número al borrador; después de ${DIAS_RESTAURAR} días el borrado es permanente.`
            : deTabla
              ? `Los ${LIMITE_MOVIMIENTOS} movimientos más recientes. Quién agregó, cambió, borró o restauró cada registro.`
              : 'Quién lo agregó, cambió o restauró y qué cambió en cada vez.'}
        </p>

        {error && <Alerta>{error}</Alerta>}
        {aviso && (
          <p className="historial-aviso" role="status">
            {aviso}
          </p>
        )}

        {!lista ? (
          !error && <p className="historial-ayuda">Cargando…</p>
        ) : lista.length === 0 ? (
          <p className="historial-ayuda">
            {vista === 'borrados' ? 'No hay borrados que se puedan restaurar.' : 'Todavía no hay movimientos.'}
          </p>
        ) : (
          <ol className="historial-lista">
            {lista.map((m) => (
              <li key={m.id} className={`historial-movimiento ${m.accion}`}>
                <header>
                  <span className="historial-accion">{ACCIONES[m.accion]}</span>
                  {deTabla && (
                    <strong>
                      {nombre} N. {m.registroId}
                    </strong>
                  )}
                  <span className="historial-quien">
                    {m.usuario ? `por ${usuarioDe(m.usuario)}` : 'por el sistema (cálculo automático)'}
                  </span>
                  <time dateTime={m.fecha}>{fechaHora(m.fecha)}</time>
                </header>

                {m.accion === 'cambio' ? (
                  <ul className="historial-cambios">
                    {Object.entries(m.datos)
                      .filter(([k]) => !OCULTOS.has(k))
                      .map(([k, par]) => {
                        const [antes, despues] = Array.isArray(par) ? par : [null, par]
                        return (
                          <li key={k}>
                            <span className="historial-campo">{etiqueta(k)}:</span> {valor(antes)}
                            <span className="historial-flecha" aria-label="cambió a">
                              {' → '}
                            </span>
                            {valor(despues)}
                          </li>
                        )
                      })}
                  </ul>
                ) : (
                  <details className="historial-datos">
                    <summary>{m.accion === 'borrado' ? 'Ver cómo estaba' : 'Ver datos'}</summary>
                    <dl>
                      {campos(m.datos).map(([k, v]) => (
                        <div key={k}>
                          <dt>{etiqueta(k)}</dt>
                          <dd>{valor(v)}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}

                {m.accion === 'borrado' && m.restaurado && (
                  <p className="historial-nota">Restaurado el {fechaHora(m.restaurado)}</p>
                )}
                {restaurable(m) && (
                  <div className="historial-restaurar">
                    <span>
                      Se puede restaurar hasta el{' '}
                      {restaurableHasta(m).toLocaleDateString('es-MX', { dateStyle: 'long' })}
                    </span>
                    <button type="button" disabled={restaurando} onClick={() => setPorRestaurar(m)}>
                      {restaurando ? 'Restaurando…' : 'Restaurar'}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {porRestaurar && (
        <Confirmacion
          titulo={`Restaurar ${nombre} N. ${porRestaurar.registroId}`}
          mensaje={`Vuelve al borrador con su mismo número y todo lo que tenía: sus datos, sus materializaciones y pendientes, y las relaciones que otros registros tenían con él (salvo las que mientras tanto se cambiaron a otro). Los visitantes lo verán al publicar.`}
          confirmar="Restaurar"
          onConfirmar={confirmarRestaurar}
          onCancelar={() => setPorRestaurar(null)}
        />
      )}
    </Modal>
  )
}

export default HistorialRegistros
