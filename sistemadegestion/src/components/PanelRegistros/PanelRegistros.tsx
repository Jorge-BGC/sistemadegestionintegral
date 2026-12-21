import { useEffect, useRef, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonAgregar from '../BotonAgregar/BotonAgregar'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import Encabezado from '../Encabezado/Encabezado'
import HistorialRegistros from '../HistorialRegistros/HistorialRegistros'
import Icono from '../Icono/Icono'
import ImportarRegistros from '../ImportarRegistros/ImportarRegistros'
import TablaRegistros from '../TablaRegistros/TablaRegistros'
import VolverArriba from '../VolverArriba/VolverArriba'
import { useRegistros } from '../../hooks/useRegistros'
import { useResaltado } from '../../hooks/useResaltado'
import { NUEVO } from '../../types/registros'
import type { Modulo, Registro } from '../../types/registros'
import { desplazamiento } from '../../utils/desplazamiento'
import { useBloquearNavegacion } from '../../hooks/useBloqueoNavegacion'
import './PanelRegistros.css'

type Props<R extends Registro, I, B, C> = {
  titulo: string
  // Ruta de la pantalla ("Matriz de Riesgos · Manufactura EPS"): título del archivo al exportar; sin ella, el título
  ruta?: string
  modulo: Modulo<R, I, B, C>
  onVolver: () => void
  // false = modo lectura: sin botón agregar ni acciones por fila
  editable: boolean
  // Tras guardar o borrar: avisa que hay cambios sin publicar
  onCambio?: () => void
}

// Dashboard completo de un módulo: encabezado, avisos y tabla (editable solo para editores)
function PanelRegistros<R extends Registro, I, B, C>({
  titulo,
  ruta,
  modulo,
  onVolver,
  editable,
  onCambio,
}: Props<R, I, B, C>) {
  const r = useRegistros(modulo, editable, onCambio)
  // Con una fila en edición no se sale desde la franja (tampoco con la flecha)
  useBloquearNavegacion(r.editando !== null)
  const { cancelar } = r
  // Historial abierto: de un registro (su número) o de toda la tabla; solo editores y si el módulo lo tiene
  const [historial, setHistorial] = useState<number | 'tabla' | null>(null)
  const conHistorial = editable && !!modulo.historial
  // Filas con cambios recientes: color y duración según los criterios de la tabla
  const resaltado = useResaltado(modulo.historial?.tabla)
  // «Importar desde Excel» abierto (solo editores y en las tablas que lo permiten: las creadas)
  const [importando, setImportando] = useState(false)
  const importable = editable && !!modulo.importar

  // Si la sesión se cierra a media edición, se descarta la fila abierta
  useEffect(() => {
    if (!editable) cancelar()
  }, [editable, cancelar])

  // Al agregar un registro, la fila nueva aparece al final de la tabla: se baja hasta ella con una
  // transición (y al inicio de la fila, si la tabla estaba desplazada a un lado) y se enfoca su primer campo
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (r.editando !== NUEVO) return
    const cuadro = requestAnimationFrame(() => {
      const fila = panel.current?.querySelector<HTMLTableRowElement>('tr.editando')
      if (!fila) return
      // inline 'start': la tabla también regresa a la primera columna en el mismo movimiento
      fila.scrollIntoView({ block: 'center', inline: 'start', behavior: desplazamiento() })
      fila.querySelector<HTMLElement>('input:not([type=hidden]):not([tabindex="-1"]), select, textarea')?.focus({
        preventScroll: true,
      })
    })
    return () => cancelAnimationFrame(cuadro)
  }, [r.editando])

  return (
    <main className="dashboard" ref={panel}>
      <Encabezado
        titulo={titulo}
        inicio={<BotonIcono icono="atras" titulo="Volver" disabled={r.editando !== null} onClick={onVolver} />}
      >
        {importable && (
          <button
            type="button"
            className="panel-registros-historial"
            disabled={!r.cat || r.editando !== null}
            onClick={() => setImportando(true)}
          >
            <Icono nombre="subir" />
            Importar desde Excel
          </button>
        )}
        {conHistorial && (
          <button
            type="button"
            className="panel-registros-historial"
            disabled={r.editando !== null}
            onClick={() => setHistorial('tabla')}
          >
            <Icono nombre="reloj" />
            Historial
          </button>
        )}
        {editable && (
          <BotonAgregar
            titulo={`Agregar ${modulo.nombre}`}
            disabled={!r.cat || r.editando !== null}
            onClick={r.nuevo}
          />
        )}
      </Encabezado>

      {r.errorCarga && (
        <Alerta>No se pudieron cargar los datos — {r.errorCarga}. ¿Ya ejecutaste el script SQL en Supabase?</Alerta>
      )}
      {r.aviso && <Alerta>{r.aviso}</Alerta>}

      {r.cat && modulo.panel?.(r.cat, { editable, recargar: r.recargar })}

      <TablaRegistros
        titulo={ruta || titulo}
        clave={modulo.historial ? `${modulo.historial.tabla}:${JSON.stringify(modulo.historial.filtro)}` : ruta || titulo}
        // Columnas ocultas: por sección (todas las matrices de Riesgos comparten las suyas)
        claveColumnas={modulo.historial?.tabla ?? ruta ?? titulo}
        grupos={modulo.grupos}
        nombre={modulo.nombre}
        textoVacio={modulo.textoVacio}
        sugerencias={r.cat ? modulo.sugerencias(r.cat) : []}
        cat={r.cat}
        editable={editable}
        onRecargar={r.recargar}
        registros={r.registros}
        cargando={!r.cat && !r.errorCarga}
        editando={r.editando}
        borrador={r.borrador}
        guardando={r.guardando}
        cambiar={r.cambiar}
        onEditar={r.editar}
        onBorrar={r.pedirBorrar}
        onHistorial={conHistorial ? (registro) => setHistorial(registro.id) : undefined}
        onGuardar={r.guardar}
        onCancelar={r.cancelar}
        resaltado={resaltado}
      />

      {r.porBorrar && (
        <Confirmacion
          titulo={`Borrar ${modulo.nombre}`}
          mensaje={`${modulo.confirmarBorrado(r.porBorrar)} ${
            modulo.historial
              ? 'Durante 30 días se puede restaurar desde «Historial»; después el borrado es permanente.'
              : 'Esta acción no se puede deshacer.'
          }`}
          confirmar="Borrar"
          peligro
          onConfirmar={r.confirmarBorrado}
          onCancelar={r.cancelarBorrar}
        />
      )}
      {conHistorial && historial !== null && modulo.historial && (
        <HistorialRegistros
          origen={modulo.historial}
          etiquetas={modulo.etiquetas}
          nombre={modulo.nombre}
          registroId={historial === 'tabla' ? undefined : historial}
          onRestaurado={() => {
            r.recargar()
            onCambio?.()
          }}
          onCerrar={() => setHistorial(null)}
        />
      )}
      {importando && importable && r.cat && modulo.importar && (
        <ImportarRegistros
          tabla={titulo}
          nombre={modulo.nombre}
          campos={modulo.importar(r.cat)}
          vacio={modulo.vacio}
          faltantes={modulo.faltantes}
          aDatos={modulo.aDatos}
          crear={modulo.crear}
          onAgregados={() => {
            r.recargar()
            onCambio?.()
          }}
          onCerrar={() => setImportando(false)}
        />
      )}
      <VolverArriba />
    </main>
  )
}

export default PanelRegistros
