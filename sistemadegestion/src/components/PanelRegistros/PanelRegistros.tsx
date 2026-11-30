import { useEffect, useRef } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonAgregar from '../BotonAgregar/BotonAgregar'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import Encabezado from '../Encabezado/Encabezado'
import TablaRegistros from '../TablaRegistros/TablaRegistros'
import VolverArriba from '../VolverArriba/VolverArriba'
import { useRegistros } from '../../hooks/useRegistros'
import { NUEVO } from '../../types/registros'
import type { Modulo, Registro } from '../../types/registros'
import { desplazamiento } from '../../utils/desplazamiento'
import './PanelRegistros.css'

type Props<R extends Registro, I, B, C> = {
  titulo: string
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
  modulo,
  onVolver,
  editable,
  onCambio,
}: Props<R, I, B, C>) {
  const r = useRegistros(modulo, editable, onCambio)
  const { cancelar } = r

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
        inicio={
          <BotonIcono
            icono="atras"
            titulo="Volver"
            disabled={r.editando !== null}
            onClick={onVolver}
          />
        }
      >
        {editable && (
          <BotonAgregar
            titulo={`Agregar ${modulo.nombre}`}
            disabled={!r.cat || r.editando !== null}
            onClick={r.nuevo}
          />
        )}
      </Encabezado>

      {r.errorCarga && (
        <Alerta>
          No se pudieron cargar los datos — {r.errorCarga}. ¿Ya ejecutaste el script SQL en Supabase?
        </Alerta>
      )}
      {r.aviso && <Alerta>{r.aviso}</Alerta>}

      {r.cat && modulo.panel?.(r.cat, { editable, recargar: r.recargar })}

      <TablaRegistros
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
        onGuardar={r.guardar}
        onCancelar={r.cancelar}
      />

      {r.porBorrar && (
        <Confirmacion
          titulo={`Borrar ${modulo.nombre}`}
          mensaje={`${modulo.confirmarBorrado(r.porBorrar)} Esta acción no se puede deshacer.`}
          confirmar="Borrar"
          peligro
          onConfirmar={r.confirmarBorrado}
          onCancelar={r.cancelarBorrar}
        />
      )}
      <VolverArriba />
    </main>
  )
}

export default PanelRegistros
