import Icono from '../Icono/Icono'
import { PALETA_NIVELES } from '../../config/criterios'
import { idNuevo, inicios, renglones } from '../../utils/criterios'
import type { NivelResultadoBorrador } from '../../types/criterios'
import './EditorNiveles.css'

type Props = {
  niveles: NivelResultadoBorrador[]
  maximo: number
  // Nombre del indicador que suma los niveles destacados ("Requieren atención"); sin él, no hay indicador
  indicador?: string
  // El último nivel sigue "en adelante" (tablas creadas) en lugar de terminar en el máximo
  abierto?: boolean
  onCambio: ((niveles: NivelResultadoBorrador[]) => void) | null
}

const MAXIMO_NIVELES = 10

// Niveles de la evaluación: nombre, color, rango de valores de la matriz que cae en cada uno y qué indica
function EditorNiveles({ niveles, maximo, indicador, abierto, onCambio }: Props) {
  const desde = inicios(niveles)
  const cambiar = (i: number, cambio: Partial<NivelResultadoBorrador>) =>
    onCambio?.(niveles.map((n, j) => (j === i ? { ...n, ...cambio } : n)))
  const quitar = (i: number) => onCambio?.(niveles.filter((_, j) => j !== i))
  // El nuevo va al final; el que era último deja un lugar libre al final para él
  const agregar = () =>
    onCambio?.([
      ...niveles.map((n, i) => (i === niveles.length - 1 ? { ...n, max: abierto ? '' : String(maximo - 1) } : n)),
      { id: idNuevo(), nombre: '', texto: '', max: '', color: '#d9d9d9', destacado: false },
    ])

  return (
    <>
      <ol className="editor-niveles">
        {niveles.map((n, i) => {
          const ultimo = i === niveles.length - 1
          const nombre = n.nombre.trim() || `Nivel ${i + 1}`
          return (
            <li key={n.id}>
              <span className="editor-niveles-muestra" style={{ background: n.color }} />
              <div className="editor-niveles-cuerpo">
                <div className="editor-niveles-titulo">
                  {onCambio ? (
                    <input
                      className="editor-niveles-nombre"
                      value={n.nombre}
                      maxLength={40}
                      placeholder="Nombre del nivel"
                      aria-label={`Nombre del nivel ${i + 1}`}
                      onChange={(e) => cambiar(i, { nombre: e.target.value })}
                    />
                  ) : (
                    <b>{n.nombre}</b>
                  )}
                  <span className="editor-niveles-rango">
                    del {Number.isFinite(desde[i]) ? desde[i] : '—'} {abierto && ultimo ? 'en adelante' : 'al '}
                    {onCambio && !ultimo ? (
                      <input
                        type="number"
                        inputMode="numeric"
                        min={Number.isFinite(desde[i]) ? desde[i] : 1}
                        max={maximo - 1}
                        step={1}
                        value={n.max}
                        aria-label={`Dónde termina el nivel ${nombre}`}
                        onChange={(e) => cambiar(i, { max: e.target.value })}
                      />
                    ) : (
                      <>{ultimo ? (abierto ? '' : maximo) : n.max || '—'}</>
                    )}
                  </span>
                  {!onCambio && indicador && n.destacado && (
                    <span className="editor-niveles-etiqueta">Cuenta en «{indicador}»</span>
                  )}
                  {onCambio && niveles.length > 2 && (
                    <button
                      type="button"
                      className="editor-niveles-quitar"
                      title={`Quitar el nivel ${nombre}`}
                      aria-label={`Quitar el nivel ${nombre}`}
                      onClick={() => quitar(i)}
                    >
                      <Icono nombre="borrar" />
                    </button>
                  )}
                </div>

                {onCambio && (
                  <div className="editor-niveles-opciones">
                    <fieldset className="editor-niveles-paleta">
                      <legend>Color de {nombre}</legend>
                      {PALETA_NIVELES.map((c) => (
                        <label key={c.color} title={c.nombre}>
                          <input
                            type="radio"
                            name={`color-${n.id}`}
                            value={c.color}
                            checked={n.color === c.color}
                            aria-label={c.nombre}
                            onChange={() => cambiar(i, { color: c.color })}
                          />
                          <span style={{ background: c.color }} />
                        </label>
                      ))}
                    </fieldset>
                    {indicador && (
                      <label className="editor-niveles-destacado">
                        <input
                          type="checkbox"
                          checked={n.destacado}
                          onChange={(e) => cambiar(i, { destacado: e.target.checked })}
                        />
                        Cuenta en «{indicador}»
                      </label>
                    )}
                  </div>
                )}

                {onCambio ? (
                  <textarea
                    value={n.texto}
                    rows={renglones(n.texto, 2)}
                    placeholder="Qué indica este nivel"
                    aria-label={`Descripción del nivel ${nombre}`}
                    onChange={(e) => cambiar(i, { texto: e.target.value })}
                  />
                ) : (
                  n.texto && <p>{n.texto}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {onCambio && niveles.length < MAXIMO_NIVELES && (
        <button type="button" className="editor-niveles-agregar" onClick={agregar}>
          <Icono nombre="mas" />
          Agregar nivel
        </button>
      )}
    </>
  )
}

export default EditorNiveles
