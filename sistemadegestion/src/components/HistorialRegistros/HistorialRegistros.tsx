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
  volverValor,
} from '../../services/historial'
import type { AccionHistorial, Movimiento } from '../../services/historial'
import type { OrigenHistorial } from '../../types/registros'
import { cambiosVisibles, datosVisibles, etiquetaHistorial, fechaHora, textoHistorial } from '../../utils/historial'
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

// Un valor guardado, legible; "(vacío)" si no había nada
const valor = (v: unknown) => textoHistorial(v) ?? <span className="historial-vacio">(vacío)</span>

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
  // "Volver al valor anterior": un campo de un cambio hecho por una persona
  const [porVolver, setPorVolver] = useState<{ m: Movimiento; campo: string; antes: unknown } | null>(null)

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

  const etiqueta = (k: string) => etiquetaHistorial(k, etiquetas)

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

  async function confirmarVolver() {
    const v = porVolver
    if (!v) return
    setPorVolver(null)
    setRestaurando(true)
    setError(null)
    setAviso(null)
    try {
      const r = await volverValor(origen.tabla, v.m.registroId, v.campo, v.antes)
      if (r === 'calculado') {
        setAviso(
          `«${etiqueta(v.campo)}» se calcula a partir de otros datos, así que no cambió: para regresarlo, vuelve a su valor anterior los datos de los que depende.`,
        )
      } else {
        setAviso(
          `«${etiqueta(v.campo)}» de ${nombre} N. ${v.m.registroId} volvió a su valor anterior. Los visitantes lo verán al publicar los cambios.`,
        )
        onRestaurado?.()
      }
      setVersion((x) => x + 1)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setRestaurando(false)
    }
  }

  // Solo cambios hechos por una persona (los del sistema son cálculos automáticos) y solo para quien puede editar
  const volvible = (m: Movimiento) => m.accion === 'cambio' && m.usuario !== null && onRestaurado !== undefined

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
                    {cambiosVisibles(m.datos).map(([k, antes, despues]) => {
                        return (
                          <li key={k}>
                            <span className="historial-campo">{etiqueta(k)}:</span> {valor(antes)}
                            <span className="historial-flecha" aria-label="cambió a">
                              {' → '}
                            </span>
                            {valor(despues)}
                            {volvible(m) && (
                              <button
                                type="button"
                                className="historial-volver"
                                disabled={restaurando}
                                onClick={() => setPorVolver({ m, campo: k, antes })}
                                title={`Regresar «${etiqueta(k)}» a como estaba antes de este cambio`}
                              >
                                Volver al valor anterior
                              </button>
                            )}
                          </li>
                        )
                    })}
                  </ul>
                ) : (
                  <details className="historial-datos">
                    <summary>{m.accion === 'borrado' ? 'Ver cómo estaba' : 'Ver datos'}</summary>
                    <dl>
                      {datosVisibles(m.datos).map(([k, v]) => (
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

      {porVolver && (
        <Confirmacion
          titulo={`Volver al valor anterior`}
          mensaje={
            <>
              <p>
                <strong>{etiqueta(porVolver.campo)}</strong> de {nombre} N. {porVolver.m.registroId} vuelve a:{' '}
                {valor(porVolver.antes)}
              </p>
              <p>
                Solo cambia ese dato; lo demás del registro queda como está ahora. Queda en el borrador: los visitantes lo
                verán al publicar. El cambio también queda en el historial.
              </p>
            </>
          }
          confirmar="Volver al valor anterior"
          onConfirmar={confirmarVolver}
          onCancelar={() => setPorVolver(null)}
        />
      )}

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
