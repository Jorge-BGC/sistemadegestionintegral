import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import type { TipoElemento } from '../../types/tablas'
import './CrearElemento.css'

type Props = {
  // Título del menú donde se crea ("Sistema de Gestión Integral", "Ejemplo"…)
  donde: string
  // Nombres que ya usan los botones de este menú (originales y visibles), para no repetirlos
  ocupados: string[]
  // En la Matriz de Riesgos se puede crear un proceso; en la de Aspectos, un área
  especial?: 'proceso' | 'area'
  // Página o archivo: se crea aquí; tabla: se abre el diseñador con este nombre; proceso o área: se piden sus datos
  onCrear: (nombre: string, tipo: TipoElemento) => Promise<void>
  onCerrar: () => void
}

const ESPECIALES: Record<'proceso' | 'area', { tipo: TipoElemento; titulo: string; texto: string }> = {
  proceso: {
    tipo: 'proceso',
    titulo: 'Proceso',
    texto: 'Una matriz de riesgos para un proceso nuevo, con su evaluación en Evaluación de Oportunidades.',
  },
  area: {
    tipo: 'area',
    titulo: 'Área',
    texto: 'Una matriz de aspectos para un área nueva, con sus procesos y actividades (siguiente paso).',
  },
}

const TIPOS: { tipo: TipoElemento; titulo: string; texto: string }[] = [
  {
    tipo: 'menu',
    titulo: 'Página con botones',
    texto: 'Abre una página con este título, vacía, donde puedes crear más botones.',
  },
  {
    tipo: 'tabla',
    titulo: 'Tabla',
    texto: 'Una tabla para capturar registros, con las columnas que diseñes (siguiente paso).',
  },
  {
    tipo: 'archivo',
    titulo: 'Archivo',
    texto: 'Muestra una imagen o un PDF, como la Política Integral.',
  },
]

// "Crear": un botón nuevo en el menú actual, de tipo página, tabla o archivo
function CrearElemento({ donde, ocupados, especial, onCrear, onCerrar }: Props) {
  const tipos = especial ? [ESPECIALES[especial], ...TIPOS] : TIPOS
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState<TipoElemento>(tipos[0].tipo)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function crear(e: FormEvent) {
    e.preventDefault()
    const limpio = nombre.trim()
    if (!limpio) return setError('Escribe el nombre del botón.')
    if (ocupados.some((o) => o.trim().toLowerCase() === limpio.toLowerCase()))
      return setError(`Ya hay un botón llamado «${limpio}» en este menú: usa otro nombre.`)
    setCreando(true)
    setError(null)
    try {
      await onCrear(limpio, tipo)
    } catch (err) {
      setError((err as Error).message)
      setCreando(false)
    }
  }

  return (
    <Modal titulo="Crear" onCerrar={onCerrar} ancho={520}>
      <form className="crear-elemento" onSubmit={crear}>
        <p className="crear-elemento-donde">
          Nuevo botón en <b>{donde}</b>. Los visitantes lo verán al publicar los cambios.
        </p>
        <label className="crear-elemento-nombre">
          <span>Nombre del botón</span>
          <input value={nombre} maxLength={80} placeholder="Ejemplo" onChange={(e) => setNombre(e.target.value)} />
        </label>
        <fieldset className="crear-elemento-tipos">
          <legend>¿Qué hace el botón?</legend>
          {tipos.map((t) => (
            <label key={t.tipo} className={tipo === t.tipo ? 'elegido' : undefined}>
              <input
                type="radio"
                name="tipo"
                value={t.tipo}
                checked={tipo === t.tipo}
                onChange={() => setTipo(t.tipo)}
              />
              <span>
                <b>{t.titulo}</b>
                <small>{t.texto}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {error && <p className="crear-elemento-error">{error}</p>}
        <footer className="crear-elemento-pie">
          <button type="button" className="crear-elemento-boton" onClick={onCerrar} disabled={creando}>
            Cancelar
          </button>
          <button type="submit" className="crear-elemento-boton principal" disabled={creando}>
            {creando
              ? 'Creando…'
              : tipo === 'tabla'
                ? 'Siguiente: columnas'
                : tipo === 'proceso' || tipo === 'area'
                  ? 'Siguiente: datos'
                  : 'Crear'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default CrearElemento
