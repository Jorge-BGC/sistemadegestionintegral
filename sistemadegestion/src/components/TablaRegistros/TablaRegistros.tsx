import FilaEdicion from '../FilaEdicion/FilaEdicion'
import FilaRegistro from '../FilaRegistro/FilaRegistro'
import { useTitulosFijos } from '../../hooks/useTitulosFijos'
import { NUEVO } from '../../types/registros'
import type { Cambiar, Editando, Grupo, Registro } from '../../types/registros'
import './TablaRegistros.css'

type Props<R extends Registro, B, C> = {
  grupos: Grupo<R, B, C>[]
  nombre: string
  textoVacio: string
  sugerencias: [id: string, valores: string[]][]
  cat: C | null
  editable: boolean
  // Para las celdas que hacen cambios por su cuenta (p. ej. registrar una materialización)
  onRecargar: () => void
  registros: R[]
  cargando: boolean
  editando: Editando
  borrador: B
  guardando: boolean
  cambiar: Cambiar<B>
  onEditar: (r: R) => void
  onBorrar: (r: R) => void
  // Historial de un registro (solo si el módulo tiene historial)
  onHistorial?: (r: R) => void
  onGuardar: () => void
  onCancelar: () => void
}

function TablaRegistros<R extends Registro, B, C>({
  grupos,
  nombre,
  textoVacio,
  sugerencias,
  cat,
  editable,
  onRecargar,
  registros,
  cargando,
  editando,
  borrador,
  guardando,
  cambiar,
  onEditar,
  onBorrar,
  onHistorial,
  onGuardar,
  onCancelar,
}: Props<R, B, C>) {
  const columnas = grupos.flatMap((g) => g.columnas)
  // Los títulos se quedan visibles bajo la franja superior al bajar por los registros
  const contenedor = useTitulosFijos<HTMLDivElement>()
  const conGrupos = grupos.some((g) => g.titulo)
  const totalColumnas = columnas.length + (editable ? 1 : 0)

  function filaEdicion(c: C, key?: number) {
    return (
      <FilaEdicion
        key={key}
        borrador={borrador}
        columnas={columnas}
        cat={c}
        guardando={guardando}
        cambiar={cambiar}
        onGuardar={onGuardar}
        onCancelar={onCancelar}
      />
    )
  }

  return (
    <>
      {sugerencias.map(([id, valores]) => (
        <datalist key={id} id={id}>
          {valores.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ))}

      <div className="tabla-contenedor" ref={contenedor}>
        <table className="matriz">
          <thead>
            {conGrupos && (
              <tr>
                {grupos.map((g) => (
                  <th key={g.titulo} colSpan={g.columnas.length} className="grupo">
                    {g.titulo}
                  </th>
                ))}
                {editable && (
                  <th rowSpan={2} className="grupo acciones-th">
                    Acciones
                  </th>
                )}
              </tr>
            )}
            <tr>
              {columnas.map((c) => (
                <th key={c.titulo}>{c.titulo}</th>
              ))}
              {!conGrupos && editable && <th className="acciones-th">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {cargando && (
              <tr>
                <td colSpan={totalColumnas} className="centro vacio">
                  Cargando…
                </td>
              </tr>
            )}
            {cat && registros.length === 0 && editando !== NUEVO && (
              <tr>
                <td colSpan={totalColumnas} className="centro vacio">
                  {textoVacio}
                </td>
              </tr>
            )}
            {cat &&
              registros.map((r) =>
                editando === r.id ? (
                  filaEdicion(cat, r.id)
                ) : (
                  <FilaRegistro
                    key={r.id}
                    registro={r}
                    columnas={columnas}
                    cat={cat}
                    nombre={nombre}
                    editable={editable}
                    onRecargar={onRecargar}
                    bloqueada={editando !== null}
                    onEditar={onEditar}
                    onBorrar={onBorrar}
                    onHistorial={onHistorial}
                  />
                ),
              )}
            {cat && editando === NUEVO && filaEdicion(cat)}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default TablaRegistros
