import { useEffect, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BitacoraPublicaciones from '../BitacoraPublicaciones/BitacoraPublicaciones'
import BotonIcono from '../BotonIcono/BotonIcono'
import Encabezado from '../Encabezado/Encabezado'
import {
  actividadReciente,
  LIMITE_ACTIVIDAD,
  type AccionHistorial,
  type MovimientoTabla,
} from '../../services/historial'
import { cambiosVisibles, etiquetaHistorial, textoHistorial } from '../../utils/historial'
import { usuarioDe } from '../../utils/usuario'
import './ActividadReciente.css'

// Una matriz o tabla del sitio: de dónde salen sus movimientos y cómo abrirla
export type DestinoActividad = {
  // Tabla del borrador y la matriz dentro de ella (como en su Historial)
  tabla: string
  filtro: Record<string, string>
  // Ruta: "Matriz de Riesgos · Manufactura EPS"
  titulo: string
  // Cómo se llama cada registro ("riesgo") y cada campo ("evento_riesgo" → "Evento / Riesgo")
  nombre: string
  etiquetas: Record<string, string>
  onAbrir: () => void
}

type Props = {
  destinos: DestinoActividad[]
  onVolver: () => void
}

const ACCIONES: Record<AccionHistorial, string> = {
  alta: 'Alta',
  cambio: 'Cambio',
  borrado: 'Borrado',
  restaurado: 'Restaurado',
}

// Cambios que se muestran de cada movimiento (el resto, en el Historial de su tabla)
const CAMBIOS_VISIBLES = 4

// Un valor guardado, legible; "(vacío)" si no había nada
const valorHistorial = (v: unknown) => textoHistorial(v) ?? <span className="historial-vacio">(vacío)</span>

const dia = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { year: 'numeric', month: '2-digit', day: '2-digit' })
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })

// "Hoy", "Ayer" o "lunes, 15 de diciembre de 2026"
function nombreDia(iso: string) {
  const d = new Date(iso)
  const hoy = new Date()
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
  if (d.toDateString() === hoy.toDateString()) return 'Hoy'
  if (d.toDateString() === ayer.toDateString()) return 'Ayer'
  const texto = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// La matriz o tabla de un movimiento: la de su tabla cuyo filtro coincide (p. ej. el proceso del riesgo)
function destinoDe(m: MovimientoTabla, destinos: DestinoActividad[]) {
  return destinos
    .filter((d) => d.tabla === m.tabla && Object.entries(d.filtro).every(([k, v]) => m.filtro?.[k] === v))
    .sort((a, b) => Object.keys(b.filtro).length - Object.keys(a.filtro).length)[0]
}

// "Matriz de Riesgos" de "Matriz de Riesgos · Manufactura EPS" (para filtrar por sección)
const seccionDe = (titulo: string) => titulo.split(' · ')[0]

// Actividad reciente de todo el sitio (solo editores): los últimos movimientos de todas las matrices y tablas
// creadas juntos, del más reciente al más antiguo, con quién, cuándo y qué cambió, y un botón para abrir la tabla.
// Lo mismo que el Historial de cada tabla, pero sin tener que abrirlas una por una.
function ActividadReciente({ destinos, onVolver }: Props) {
  const [lista, setLista] = useState<MovimientoTabla[] | null>(null)
  const [hayMas, setHayMas] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conSistema, setConSistema] = useState(false)
  const [persona, setPersona] = useState('')
  const [accion, setAccion] = useState<AccionHistorial | ''>('')
  const [seccion, setSeccion] = useState('')
  const [pestana, setPestana] = useState<'movimientos' | 'publicaciones'>('movimientos')

  const tablas = [...new Set(destinos.map((d) => d.tabla))]
  const claveTablas = tablas.join(',')

  // Al abrir y al cambiar "Incluir cálculos automáticos": desde el principio
  useEffect(() => {
    let vigente = true
    actividadReciente(claveTablas.split(','), conSistema)
      .then((m) => {
        if (!vigente) return
        setLista(m)
        setHayMas(m.length === LIMITE_ACTIVIDAD)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [claveTablas, conSistema])

  async function cargarMas() {
    if (!lista) return
    setCargando(true)
    try {
      const mas = await actividadReciente(tablas, conSistema, lista.length)
      setLista([...lista, ...mas.filter((m) => !lista.some((x) => x.id === m.id))])
      setHayMas(mas.length === LIMITE_ACTIVIDAD)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCargando(false)
    }
  }

  const conDestino = (lista ?? []).map((m) => ({ m, d: destinoDe(m, destinos) }))
  const personas = [...new Set((lista ?? []).map((m) => m.usuario ?? ''))].sort()
  const secciones = [...new Set(destinos.map((d) => seccionDe(d.titulo)))]
  const visibles = conDestino.filter(
    ({ m, d }) =>
      (!persona || (m.usuario ?? '') === persona) &&
      (!accion || m.accion === accion) &&
      (!seccion || (d && seccionDe(d.titulo) === seccion)),
  )
  // Por día, en el orden en que llegan (del más reciente)
  const dias: { clave: string; nombre: string; movimientos: typeof visibles }[] = []
  for (const x of visibles) {
    const clave = dia(x.m.fecha)
    const ultimo = dias[dias.length - 1]
    if (ultimo?.clave === clave) ultimo.movimientos.push(x)
    else dias.push({ clave, nombre: nombreDia(x.m.fecha), movimientos: [x] })
  }
  const filtrando = !!(persona || accion || seccion)
  // Para la bitácora: el nombre de cada tabla creada (las matrices y documentos tienen el suyo fijo)
  const nombresTablas = Object.fromEntries(destinos.filter((d) => d.tabla.startsWith('tp_')).map((d) => [d.tabla, d.titulo]))

  return (
    <main className="dashboard actividad-reciente">
      <Encabezado titulo="Actividad reciente" inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />} />
      <div className="actividad-pestanas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'movimientos'}
          onClick={() => setPestana('movimientos')}
        >
          Movimientos de registros
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === 'publicaciones'}
          onClick={() => setPestana('publicaciones')}
        >
          Publicaciones
        </button>
      </div>
      {pestana === 'publicaciones' ? (
        <BitacoraPublicaciones nombres={nombresTablas} />
      ) : (
        <>
        <p className="actividad-contexto">
          Los cambios más recientes de todas las matrices y tablas creadas, juntos: quién agregó, cambió, borró o
          restauró cada registro y cuándo. Solo los ven los editores. Para ver todo el detalle o restaurar un borrado,
          abre la tabla y su <b>Historial</b>.
        </p>

        <div className="actividad-filtros">
          <label>
            Persona
            <select value={persona} onChange={(e) => setPersona(e.target.value)}>
              <option value="">Todas</option>
              {personas.map((p) => (
                <option key={p} value={p}>
                  {p ? usuarioDe(p) : 'El sistema (cálculo automático)'}
                </option>
              ))}
            </select>
          </label>
          <label>
            Movimiento
            <select value={accion} onChange={(e) => setAccion(e.target.value as AccionHistorial | '')}>
              <option value="">Todos</option>
              {(Object.keys(ACCIONES) as AccionHistorial[]).map((a) => (
                <option key={a} value={a}>
                  {ACCIONES[a]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sección
            <select value={seccion} onChange={(e) => setSeccion(e.target.value)}>
              <option value="">Todas</option>
              {secciones.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label
            className="actividad-sistema"
            title="Movimientos del recálculo diario de probabilidad y frecuencia. Desde el 22/12/2026 ya no se registran; solo trae los anteriores."
          >
            <input type="checkbox" checked={conSistema} onChange={(e) => {
                // Se vuelve a leer desde el principio
                setLista(null)
                setError(null)
                setConSistema(e.target.checked)
              }} />
            Incluir cálculos automáticos
          </label>
        </div>

        {error && <Alerta>No se pudo cargar la actividad — {error}</Alerta>}
        {!lista && !error && <p className="actividad-vacio">Cargando…</p>}
        {lista && (
          <p className="actividad-resumen" role="status">
            {filtrando
              ? `${visibles.length} de los ${lista.length} movimientos más recientes`
              : `Los ${lista.length} movimientos más recientes`}
            {hayMas && ' (hay más; «Cargar más» al final)'}
          </p>
        )}
        {lista && visibles.length === 0 && (
          <p className="actividad-vacio">
            {filtrando ? 'Ningún movimiento coincide con los filtros.' : 'Todavía no hay movimientos.'}
          </p>
        )}

        {dias.map((d) => (
          <section key={d.clave} className="actividad-dia" aria-label={d.nombre}>
            <h2>{d.nombre}</h2>
            <ol>
              {d.movimientos.map(({ m, d: destino }) => {
                const cambios = m.accion === 'cambio' ? cambiosVisibles(m.datos) : []
                const etiqueta = (k: string) => etiquetaHistorial(k, destino?.etiquetas ?? {})
                return (
                  <li key={m.id} className={`actividad-movimiento ${m.accion}`}>
                    <time dateTime={m.fecha}>{hora(m.fecha)}</time>
                    <div className="actividad-cuerpo">
                      <header>
                        <span className="actividad-accion">{ACCIONES[m.accion]}</span>
                        <strong>
                          {destino?.nombre ?? 'registro'} N. {m.registroId}
                        </strong>
                        <span className="actividad-donde">{destino?.titulo ?? m.tabla}</span>
                        <span className="actividad-quien">
                          {m.usuario ? `por ${usuarioDe(m.usuario)}` : 'por el sistema (cálculo automático)'}
                        </span>
                      </header>
                      {cambios.length > 0 && (
                        <ul className="actividad-cambios">
                          {cambios.slice(0, CAMBIOS_VISIBLES).map(([k, antes, despues]) => {
                            return (
                              <li key={k}>
                                <span className="actividad-campo">{etiqueta(k)}:</span> {valorHistorial(antes)}
                                <span aria-label="cambió a">{' → '}</span>
                                {valorHistorial(despues)}
                              </li>
                            )
                          })}
                          {cambios.length > CAMBIOS_VISIBLES && (
                            <li className="actividad-mas">y {cambios.length - CAMBIOS_VISIBLES} cambios más</li>
                          )}
                        </ul>
                      )}
                    </div>
                    {destino && (
                      <button type="button" className="actividad-abrir" onClick={destino.onAbrir}>
                        Abrir
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        ))}

        {lista && hayMas && (
          <button type="button" className="actividad-mas-boton" disabled={cargando} onClick={() => void cargarMas()}>
            {cargando ? 'Cargando…' : 'Cargar más'}
          </button>
        )}
        </>
      )}
    </main>
  )
}

export default ActividadReciente
