import SeccionCriterio from '../SeccionCriterio/SeccionCriterio'
import {
  CANTIDAD_MAXIMA,
  PALETA_RESALTADO,
  colorValido,
  nombreUnidad,
  textoDuracion,
  type Resaltado,
  type UnidadResaltado,
} from '../../services/resaltado'
import './CriterioResaltado.css'

type Props = {
  // null mientras se lee
  valor: Resaltado | null
  editando: boolean
  // null: solo lectura
  onCambio: ((r: Resaltado) => void) | null
}

const UNIDADES: UnidadResaltado[] = ['dias', 'meses', 'anios']

// Tarjeta de criterios: las filas que un editor modifica se resaltan con un color durante un tiempo
function CriterioResaltado({ valor, editando, onCambio }: Props) {
  const cambiar = (parte: Partial<Resaltado>) => valor && onCambio?.({ ...valor, ...parte })
  const propio = valor && !PALETA_RESALTADO.some((p) => p.color === valor.color.toLowerCase())

  return (
    <SeccionCriterio
      titulo="Resaltado de cambios"
      editando={editando}
      descripcion="Las filas que un editor modifica quedan resaltadas con un color durante un tiempo, para que todos vean qué cambió. Las altas y los recálculos automáticos no cuentan. Los visitantes lo ven al publicar."
    >
      {!valor ? (
        <p className="criterio-resaltado-cargando">Cargando…</p>
      ) : !onCambio ? (
        <div className="criterio-resaltado">
          {valor.activo ? (
            <p className="criterio-resaltado-muestra" style={{ background: valor.color }}>
              Fila con cambios: se ve así durante <b>{textoDuracion(valor)}</b> desde el último cambio.
            </p>
          ) : (
            <p className="criterio-resaltado-apagado">Sin resaltado: las filas con cambios se ven como las demás.</p>
          )}
        </div>
      ) : (
        <div className="criterio-resaltado editando">
          <label className="criterio-resaltado-activo">
            <input type="checkbox" checked={valor.activo} onChange={(e) => cambiar({ activo: e.target.checked })} />
            Resaltar las filas con cambios
          </label>

          {valor.activo && (
            <>
              <fieldset className="criterio-resaltado-paleta">
                <legend>Color</legend>
                {PALETA_RESALTADO.map((c) => (
                  <label key={c.color} title={c.nombre}>
                    <input
                      type="radio"
                      name="color-resaltado"
                      value={c.color}
                      checked={valor.color.toLowerCase() === c.color}
                      aria-label={c.nombre}
                      onChange={() => cambiar({ color: c.color })}
                    />
                    <span style={{ background: c.color }} />
                  </label>
                ))}
                <label className={propio ? 'criterio-resaltado-propio elegido' : 'criterio-resaltado-propio'}>
                  <input
                    type="color"
                    value={colorValido(valor.color) ? valor.color.toLowerCase() : '#fff4ce'}
                    onChange={(e) => cambiar({ color: e.target.value })}
                  />
                  Otro color
                </label>
              </fieldset>

              <div className="criterio-resaltado-duracion">
                <span>Dura</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={CANTIDAD_MAXIMA}
                  step={1}
                  value={valor.cantidad || ''}
                  aria-label="Cuánto dura el resaltado"
                  onChange={(e) =>
                    cambiar({ cantidad: Math.min(CANTIDAD_MAXIMA, Math.max(0, Math.trunc(Number(e.target.value)))) })
                  }
                />
                <select
                  value={valor.unidad}
                  aria-label="Unidad"
                  onChange={(e) => cambiar({ unidad: e.target.value as UnidadResaltado })}
                >
                  {UNIDADES.map((u) => (
                    <option key={u} value={u}>
                      {nombreUnidad(u, valor.cantidad)}
                    </option>
                  ))}
                </select>
                <span>desde el último cambio</span>
              </div>

              <p className="criterio-resaltado-muestra" style={{ background: valor.color }}>
                Así se ve una fila con cambios.
              </p>
            </>
          )}
        </div>
      )}
    </SeccionCriterio>
  )
}

export default CriterioResaltado
