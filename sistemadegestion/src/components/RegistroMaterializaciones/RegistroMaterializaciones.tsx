import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Confirmacion from '../Confirmacion/Confirmacion'
import Icono from '../Icono/Icono'
import Modal from '../Modal/Modal'
import { formatoFecha } from '../../utils/fecha'
import { usuarioDe } from '../../utils/usuario'
import './RegistroMaterializaciones.css'

export type ElementoRegistro = {
  clave: string
  fecha: string // aaaa-mm-dd
  nota: string
  autor: string
  // De dónde viene, si no es un registro directo: "Aspecto ambiental N. 7"
  origen?: string
  // Solo los registros directos se pueden borrar desde aquí
  borrar?: () => Promise<void>
}

type Props = {
  // Arriba de la pregunta: el número del registro, el contador de recurrencia…
  encabezado?: ReactNode
  // Título del modal con la lista: "Materializaciones del riesgo N. 83"
  tituloLista: string
  elementos: ElementoRegistro[] // los más recientes primero
  // Solo los editores registran o borran; todos ven el registro
  editable: boolean
  // Texto del modal: qué se va a registrar y qué se recalcula
  explicacion: ReactNode
  mensajeBorrar: (fecha: string) => string
  // Si se da, el modal pide también un "Folio de Acciones" (opcional), con este texto de ayuda
  ayudaFolio?: ReactNode
  onRegistrar: (fecha: string, nota: string, folio: string) => Promise<void>
  // Tras registrar o borrar: la base recalculó valores, hay que volver a leer
  onCambio: () => void
}

// Hoy en la zona horaria del navegador, como aaaa-mm-dd (lo que usa <input type="date">)
function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Segundos que se ve el aviso "Se registró…"
const DURACION_AVISO = 4000

// "¿Se materializó?" con su casilla, el modal para registrarlo y "N veces", que abre la lista en un modal
function RegistroMaterializaciones({
  encabezado,
  tituloLista,
  elementos,
  editable,
  explicacion,
  mensajeBorrar,
  ayudaFolio,
  onRegistrar,
  onCambio,
}: Props) {
  const [registrando, setRegistrando] = useState(false)
  // Modal con la lista de materializaciones
  const [listaAbierta, setListaAbierta] = useState(false)
  // Aviso breve tras registrar (no abre la lista, para no estorbar)
  const [aviso, setAviso] = useState<string | null>(null)
  const [porBorrar, setPorBorrar] = useState<ElementoRegistro | null>(null)
  const [fecha, setFecha] = useState(hoy)
  const [nota, setNota] = useState('')
  const [folio, setFolio] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const n = elementos.length

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), DURACION_AVISO)
    return () => clearTimeout(t)
  }, [aviso])

  function abrir() {
    setFecha(hoy())
    setNota('')
    setFolio('')
    setError(null)
    setRegistrando(true)
  }

  async function registrar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setError(null)
    try {
      await onRegistrar(fecha, nota, folio)
      setRegistrando(false)
      setAviso(`Se registró la materialización del ${formatoFecha(fecha)}.`)
      onCambio()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  async function borrar() {
    const e = porBorrar
    setPorBorrar(null)
    if (!e?.borrar) return
    try {
      await e.borrar()
      onCambio()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="materializacion">
      {encabezado}

      {editable && (
        <label className="materializacion-pregunta">
          ¿Se materializó?
          {/* Marcada solo mientras se confirma; al registrar (o cancelar) vuelve a quedar vacía,
              para que se vea que se puede usar otra vez. El historial está en "N veces". */}
          <input type="checkbox" checked={registrando} onChange={abrir} />
        </label>
      )}

      {n > 0 && (
        <button
          type="button"
          className="materializacion-desplegar"
          aria-haspopup="dialog"
          onClick={() => setListaAbierta(true)}
          title="Ver las materializaciones"
        >
          <Icono nombre="lista" />
          {n} {n === 1 ? 'vez' : 'veces'}
        </button>
      )}

      {n > 0 && listaAbierta && (
        <Modal titulo={tituloLista} onCerrar={() => setListaAbierta(false)} ancho={560}>
          <p className="materializacion-resumen">
            {n === 1 ? 'Se ha materializado 1 vez' : `Se ha materializado ${n} veces`}. Las más recientes primero.
          </p>
          <ul className="materializacion-lista en-modal">
            {elementos.map((e) => (
              <li key={e.clave}>
                <span className="materializacion-fecha">{formatoFecha(e.fecha)}</span>
                {e.origen && <span className="materializacion-origen">{e.origen}</span>}
                {e.nota && <span className="materializacion-nota">{e.nota}</span>}
                {e.autor && <span className="materializacion-autor">{usuarioDe(e.autor)}</span>}
                {editable && e.borrar && (
                  <button
                    type="button"
                    className="materializacion-borrar"
                    onClick={() => setPorBorrar(e)}
                    title="Borrar este registro"
                    aria-label={`Borrar materialización del ${formatoFecha(e.fecha)}`}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {error && !registrando && <p className="materializacion-error">{error}</p>}

      {/* Aviso flotante abajo al centro; se va solo */}
      {aviso &&
        createPortal(
          <div className="materializacion-aviso-registro" role="status">
            <span aria-hidden="true">✓</span> {aviso}
          </div>,
          document.body,
        )}

      {registrando && (
        <Modal titulo="¿Se materializó?" onCerrar={() => setRegistrando(false)} ancho={440}>
          <form className="materializacion-formulario" onSubmit={registrar}>
            {explicacion}
            <label>
              Fecha
              <input type="date" value={fecha} max={hoy()} onChange={(ev) => setFecha(ev.target.value)} required />
            </label>
            <label>
              Nota (opcional)
              <textarea
                value={nota}
                onChange={(ev) => setNota(ev.target.value)}
                rows={2}
                placeholder="Qué pasó, dónde, folio de seguimiento…"
              />
            </label>
            {ayudaFolio !== undefined && (
              <label>
                Folio de Acciones
                <input
                  type="text"
                  value={folio}
                  onChange={(ev) => setFolio(ev.target.value)}
                  placeholder="Folio de las acciones para atenderlo"
                />
                <small className="materializacion-ayuda">{ayudaFolio}</small>
              </label>
            )}
            {error && <p className="materializacion-error">{error}</p>}
            <footer>
              <button type="button" className="materializacion-cancelar" onClick={() => setRegistrando(false)}>
                Cancelar
              </button>
              <button type="submit" className="materializacion-registrar" disabled={guardando}>
                {guardando ? 'Registrando…' : 'Registrar'}
              </button>
            </footer>
          </form>
        </Modal>
      )}

      {porBorrar && (
        <Confirmacion
          titulo="Borrar materialización"
          mensaje={mensajeBorrar(porBorrar.fecha)}
          confirmar="Borrar"
          peligro
          onConfirmar={borrar}
          onCancelar={() => setPorBorrar(null)}
        />
      )}
    </div>
  )
}

export default RegistroMaterializaciones
