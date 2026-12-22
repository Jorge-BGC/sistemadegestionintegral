import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { actividadesDeTexto, renglones, textoDeActividades } from '../../utils/datosProceso'
import type { ActividadCatalogo } from '../../types/aspectos'
import type { DatosProceso as Datos } from '../../types/tablas'
import './DatosProceso.css'

type Props = {
  tipo: 'proceso' | 'area'
  // Nombre del botón (el visible)
  nombre: string
  // Sin datos: se está creando
  inicial?: Datos
  // Área: matrices de riesgos que se pueden relacionar (procesos creados sin otra área)
  matricesRiesgos?: { valor: string; etiqueta: string }[]
  onGuardar: (datos: Datos) => Promise<void>
  onCerrar: () => void
}

// Lo que necesita la matriz de un proceso o un área creada desde el sitio: al crearla y después ("Datos del …")
function DatosProceso({ tipo, nombre, inicial, matricesRiesgos = [], onGuardar, onCerrar }: Props) {
  const creando = !inicial
  const [procesos, setProcesos] = useState((inicial?.procesos ?? (tipo === 'area' ? [nombre] : [])).join('\n'))
  const [actividades, setActividades] = useState(
    tipo === 'area'
      ? textoDeActividades((inicial?.actividades ?? []) as ActividadCatalogo[])
      : ((inicial?.actividades ?? []) as string[]).join('\n'),
  )
  const [riesgos, setRiesgos] = useState(inicial?.procesoRiesgos ?? '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    let datos: Datos
    if (tipo === 'proceso') {
      datos = { procesos: [], actividades: renglones(actividades), procesoRiesgos: null }
    } else {
      const lista = renglones(procesos)
      if (lista.length === 0) return setError('Escribe al menos un proceso del área.')
      const acts = actividadesDeTexto(actividades)
      if (acts.error) return setError(acts.error)
      if (acts.lista.length === 0) return setError('Escribe al menos una actividad con su subactividad.')
      datos = { procesos: lista, actividades: acts.lista, procesoRiesgos: riesgos || null }
    }
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(datos)
    } catch (err) {
      setError((err as Error).message)
      setGuardando(false)
    }
  }

  const titulo = `${creando ? 'Crear' : 'Datos de'} ${tipo === 'proceso' ? 'proceso' : 'área'}: ${nombre}`

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} ancho={600}>
      <form className="datos-proceso" onSubmit={guardar}>
        <p className="datos-proceso-texto">
          {tipo === 'proceso'
            ? 'Tendrá su matriz en Matriz de Riesgos y, con el mismo nombre, su evaluación en Evaluación de Oportunidades. Usa los mismos criterios de evaluación y las mismas columnas que los demás procesos.'
            : 'Tendrá su matriz en Matriz de Aspectos e Impactos Ambientales, con los mismos criterios de evaluación y las mismas columnas que las demás áreas.'}
          {creando && ' Los visitantes la verán al publicar los cambios.'}
        </p>

        {tipo === 'area' && (
          <label className="datos-proceso-campo">
            <span>Procesos del área</span>
            <small>
              Los valores de la columna Proceso, uno por renglón. Con uno solo, ya viene puesto; con dos o tres, se elige
              con un interruptor; con más, de una lista.
            </small>
            <textarea rows={3} value={procesos} onChange={(e) => setProcesos(e.target.value)} />
          </label>
        )}

        <label className="datos-proceso-campo">
          <span>{tipo === 'proceso' ? 'Actividades sugeridas (opcional)' : 'Actividades'}</span>
          <small>
            {tipo === 'proceso'
              ? 'Lo que sugiere la columna Fuente / Actividad al escribir, una por renglón. Se puede escribir cualquier otra.'
              : 'Lo que se elige en Actividad/Evento: cada actividad principal en su renglón y, debajo, sus subactividades empezando con guion (-).'}
          </small>
          <textarea
            rows={tipo === 'area' ? 8 : 5}
            value={actividades}
            placeholder={tipo === 'area' ? 'Recepción de materiales\n- Descarga\n- Almacenaje' : 'Recepción de materiales\nEmbarque'}
            onChange={(e) => setActividades(e.target.value)}
          />
        </label>

        {tipo === 'area' && (
          <label className="datos-proceso-campo">
            <span>Matriz de riesgos relacionada</span>
            <small>
              Para relacionar sus aspectos con riesgos ("Relacionar riesgo") y verlos en la Evaluación de Oportunidades de
              ese proceso. Solo procesos creados desde el sitio que no tengan ya un área.
            </small>
            <select value={riesgos} onChange={(e) => setRiesgos(e.target.value)}>
              <option value="">Ninguna</option>
              {matricesRiesgos.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.etiqueta}
                </option>
              ))}
            </select>
          </label>
        )}

        {!creando && (
          <p className="datos-proceso-nota">
            Se aplica en cuanto guardas. Los registros que ya existen se quedan con lo que tienen.
          </p>
        )}
        {error && <p className="datos-proceso-error">{error}</p>}
        <footer className="datos-proceso-pie">
          <button type="button" className="datos-proceso-boton" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="datos-proceso-boton principal" disabled={guardando}>
            {guardando ? 'Guardando…' : creando ? 'Crear' : 'Guardar'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default DatosProceso
