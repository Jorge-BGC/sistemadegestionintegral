import { useState } from 'react'
import type { CSSProperties, DragEvent, KeyboardEvent } from 'react'
import foto from '../../assets/portada.jpg'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import CrearElemento from '../CrearElemento/CrearElemento'
import EditarElemento from '../EditarElemento/EditarElemento'
import EditarPortada from '../EditarPortada/EditarPortada'
import Icono from '../Icono/Icono'
import MoverElemento from '../MoverElemento/MoverElemento'
import type { DestinoMover } from '../MoverElemento/MoverElemento'
import { BUCKET_ICONOS, FOTO, TITULO, ordenarPor } from '../../services/disposicion'
import { useUrlArchivo } from '../../hooks/useUrlArchivo'
import ImagenGuardada from '../ImagenGuardada/ImagenGuardada'
import type { Personalizacion } from '../../services/disposicion'
import { useBloquearNavegacion } from '../../hooks/useBloqueoNavegacion'
import { useMarcarModoEditor } from '../../hooks/useModoEditor'
import { estiloColor } from '../../utils/color'
import type { TipoElemento } from '../../types/tablas'
import './Bienvenida.css'

export type OpcionInicio = {
  // Nombre original del botón: también identifica al botón para su orden y su personalización
  titulo: string
  onAbrir: () => void
  // Botones creados desde el sitio: en el Modo editor se pueden eliminar (la base solo lo permite si está vacío)
  onEliminar?: () => Promise<void>
  // Botones creados: en el Modo editor se pueden pasar a otro menú ("Mover a…")
  mover?: { destinos: DestinoMover[]; onMover: (menu: string) => Promise<void> }
}

type Props = {
  titulo: string
  opciones: OpcionInicio[]
  // Botones creados desde el sitio en este menú (van después de los fijos, salvo que se reordenen)
  extras?: OpcionInicio[]
  // Opciones aparte, debajo de una línea separadora (p. ej. Información Visual)
  secundarias?: OpcionInicio[]
  // Sin onVolver es la portada; con onVolver es un submenú
  onVolver?: () => void
  // Orden guardado de los botones (nombres originales); los que no estén van al final en su orden original
  orden?: string[]
  // Nombre y color de cada botón y texto del título (TITULO), si se cambiaron
  personalizacion?: Map<string, Personalizacion>
  // Botones ocultos de este menú (originales o creados, por su nombre original): no se muestran
  ocultos?: Set<string>
  // Solo editores: "Modo editor" (ordenar arrastrando y editar con el lápiz) y cómo guardar
  editor?: {
    // null = volver al orden original
    onGuardarOrden: (claves: string[] | null) => Promise<void>
    onGuardarElemento: (elemento: string, p: Personalizacion, archivo: File | null) => Promise<void>
    // "Crear": un botón nuevo en este menú (página, tabla o archivo)
    onCrear?: (nombre: string, tipo: TipoElemento) => Promise<void>
    // Además de página, tabla y archivo: proceso (Matriz de Riesgos) o área (Matriz de Aspectos)
    especial?: 'proceso' | 'area'
    // Ocultar (true, el ojo) o restaurar (false) un botón principal, original o creado
    onOcultar?: (titulo: string, ocultar: boolean) => Promise<void>
  }
}

// Mueve el elemento de la posición "desde" a la posición "hasta"
function mover<T>(lista: T[], desde: number, hasta: number) {
  const copia = [...lista]
  const [elemento] = copia.splice(desde, 1)
  copia.splice(hasta, 0, elemento)
  return copia
}

const iguales = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])

// Pantalla de menú: título centrado y un botón por cada opción
function Bienvenida({
  titulo,
  opciones: fijas,
  extras,
  secundarias,
  onVolver,
  orden,
  personalizacion,
  ocultos,
  editor,
}: Props) {
  const originales = [...fijas, ...(extras ?? [])].filter((o) => !ocultos?.has(o.titulo))
  // Los que están ocultos (para "Restaurar" en el Modo editor)
  const escondidos = [...fijas, ...(extras ?? [])].filter((o) => ocultos?.has(o.titulo))
  const opciones = ordenarPor(originales, orden)
  // Orden que se está acomodando; null = fuera del modo editor
  const [acomodo, setAcomodo] = useState<string[] | null>(null)
  const [arrastrado, setArrastrado] = useState<string | null>(null)
  // Elemento con el modal de edición abierto (nombre original del botón o TITULO)
  const [editando, setEditando] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  // Botón creado que espera confirmación para eliminarse
  const [porEliminar, setPorEliminar] = useState<OpcionInicio | null>(null)
  const [porMover, setPorMover] = useState<OpcionInicio | null>(null)
  const modo = acomodo !== null
  // Con el Modo editor abierto no se sale desde la franja (tampoco con la flecha)
  useBloquearNavegacion(modo)
  // El pie también se edita con el Modo editor (correos de contacto)
  useMarcarModoEditor(modo)

  const texto = (clave: string) => personalizacion?.get(clave)?.texto ?? clave
  const color = (clave: string) => personalizacion?.get(clave)?.color ?? null
  // Icono a la izquierda del nombre (decorativo: el nombre ya dice qué es)
  const icono = (clave: string) => {
    const ruta = personalizacion?.get(clave)?.icono
    return ruta ? <ImagenGuardada bucket={BUCKET_ICONOS} ruta={ruta} className="bienvenida-icono" /> : null
  }
  const tituloVisible = personalizacion?.get(TITULO)?.texto ?? titulo
  // Foto de la portada: la elegida en el Modo editor o, si no hay, la original
  const rutaFoto = personalizacion?.get(FOTO)?.icono ?? null
  const fotoGuardada = useUrlArchivo(BUCKET_ICONOS, rutaFoto)
  const fotoVisible = rutaFoto ? fotoGuardada : foto
  const [editandoFoto, setEditandoFoto] = useState(false)
  const porClave = new Map([...originales, ...(secundarias ?? [])].map((o) => [o.titulo, o]))

  const botones = (os: OpcionInicio[]) =>
    os.map((o) => (
      <button
        key={o.titulo}
        type="button"
        className="bienvenida-boton"
        style={estiloColor(color(o.titulo))}
        onClick={o.onAbrir}
      >
        {icono(o.titulo)}
        {texto(o.titulo)}
      </button>
    ))

  const lapiz = (clave: string, nombre: string) => (
    <button
      type="button"
      className="bienvenida-lapiz"
      onClick={() => setEditando(clave)}
      title={`Editar “${nombre}”`}
      aria-label={`Editar ${nombre}`}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
    >
      <Icono nombre="editar" />
    </button>
  )

  function entrar() {
    setError(null)
    setAcomodo(opciones.map((o) => o.titulo))
  }

  // Guarda el orden solo si cambió; si quedó como el original, se borra el orden guardado
  async function guardarOrden() {
    if (!acomodo || !editor) return
    if (
      iguales(
        acomodo,
        opciones.map((o) => o.titulo),
      )
    ) {
      setAcomodo(null)
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await editor.onGuardarOrden(
        iguales(
          acomodo,
          originales.map((o) => o.titulo),
        )
          ? null
          : acomodo,
      )
      setAcomodo(null)
    } catch (e) {
      setError(`No se pudo guardar: ${(e as Error).message}`)
    } finally {
      setGuardando(false)
    }
  }

  // Al pasar sobre otro botón mientras se arrastra, el arrastrado toma su lugar
  function sobre(destino: string) {
    if (!acomodo || !arrastrado || arrastrado === destino) return
    setAcomodo(mover(acomodo, acomodo.indexOf(arrastrado), acomodo.indexOf(destino)))
  }

  // Teclado: flechas izquierda/arriba y derecha/abajo mueven el botón con foco
  function tecla(e: KeyboardEvent<HTMLDivElement>, t: string) {
    if (!acomodo || e.target !== e.currentTarget) return
    const i = acomodo.indexOf(t)
    const paso =
      e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0
    if (!paso) return
    e.preventDefault()
    const j = Math.min(Math.max(i + paso, 0), acomodo.length - 1)
    if (j === i) return
    setAcomodo(mover(acomodo, i, j))
    // Mantener el foco en el botón que se movió
    requestAnimationFrame(() =>
      document.querySelector<HTMLDivElement>(`.bienvenida-item[data-clave="${CSS.escape(t)}"]`)?.focus(),
    )
  }

  // Ojo: oculta el botón al momento (sin revisar si tiene información: no se borra nada). Se guarda el orden que
  // se está acomodando sin él
  async function ocultar(clave: string) {
    setError(null)
    try {
      await editor!.onOcultar!(clave, true)
      setAcomodo((a) => a && a.filter((t) => t !== clave))
    } catch (e) {
      setError(`No se pudo ocultar: ${(e as Error).message}`)
    }
  }

  // En modo editor: cada botón con su lápiz; los principales además se arrastran y tienen el ojo
  const item = (clave: string, arrastrable: boolean) => (
    <div
      key={clave}
      data-clave={clave}
      className={['bienvenida-item', arrastrable ? 'arrastrable' : '', clave === arrastrado ? 'arrastrando' : '']
        .join(' ')
        .trim()}
      {...(arrastrable && {
        draggable: true,
        tabIndex: 0,
        title: 'Arrastra para cambiar el orden (o usa las flechas del teclado)',
        onDragStart: (e: DragEvent) => {
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('text/plain', clave)
          setArrastrado(clave)
        },
        onDragEnter: () => sobre(clave),
        onDragOver: (e: DragEvent) => e.preventDefault(),
        onDrop: (e: DragEvent) => e.preventDefault(),
        onDragEnd: () => setArrastrado(null),
        onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => tecla(e, clave),
      })}
    >
      <span className="bienvenida-boton" style={estiloColor(color(clave))}>
        {arrastrable && (
          <span className="bienvenida-asa" aria-hidden="true">
            ⠿
          </span>
        )}
        {icono(clave)}
        {texto(clave)}
      </span>
      {lapiz(clave, texto(clave))}
      {arrastrable && editor?.onOcultar && (
        <button
          type="button"
          className="bienvenida-lapiz bienvenida-ojo"
          onClick={() => ocultar(clave)}
          title={`Ocultar “${texto(clave)}” (no se borra nada; se restaura abajo, en Ocultos)`}
          aria-label={`Ocultar ${texto(clave)}`}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        >
          <Icono nombre="ocultar" />
        </button>
      )}
      {porClave.get(clave)?.mover && (
        <button
          type="button"
          className="bienvenida-lapiz bienvenida-mover"
          onClick={() => setPorMover(porClave.get(clave)!)}
          title={`Mover “${texto(clave)}” a otro menú`}
          aria-label={`Mover ${texto(clave)} a otro menú`}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        >
          <Icono nombre="mover" />
        </button>
      )}
      {porClave.get(clave)?.onEliminar && (
        <button
          type="button"
          className="bienvenida-lapiz bienvenida-eliminar"
          onClick={() => setPorEliminar(porClave.get(clave)!)}
          title={`Eliminar “${texto(clave)}”`}
          aria-label={`Eliminar ${texto(clave)}`}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        >
          <Icono nombre="borrar" />
        </button>
      )}
    </div>
  )

  const original = editando === TITULO ? titulo : (porClave.get(editando ?? '')?.titulo ?? '')

  return (
    <main className={['bienvenida', onVolver ? '' : 'portada', modo ? 'modo-editor' : ''].filter(Boolean).join(' ')}>
      {onVolver && (
        <div className="bienvenida-volver">
          <BotonIcono icono="atras" titulo="Volver" onClick={onVolver} disabled={modo} />
        </div>
      )}

      {/* En la portada el título va sobre la foto de la planta, como en el SharePoint */}
      <div
        className={onVolver ? 'bienvenida-titulo' : 'bienvenida-titulo bienvenida-heroe'}
        style={onVolver || !fotoVisible ? undefined : ({ '--foto': `url("${fotoVisible}")` } as CSSProperties)}
      >
        <h1>{tituloVisible}</h1>
        {modo && lapiz(TITULO, 'el título')}
        {modo && !onVolver && editor && (
          <button type="button" className="bienvenida-cambiar-foto" onClick={() => setEditandoFoto(true)}>
            <Icono nombre="editar" />
            Cambiar imagen
          </button>
        )}
      </div>

      {acomodo ? (
        <div className="bienvenida-acciones" aria-label="Arrastra los botones para cambiar su orden">
          {acomodo.map((clave) => item(clave, true))}
        </div>
      ) : (
        <div className="bienvenida-acciones">{botones(opciones)}</div>
      )}

      {secundarias && secundarias.length > 0 && (
        <>
          <hr className="bienvenida-separador" />
          <div className="bienvenida-acciones">
            {modo ? secundarias.map((o) => item(o.titulo, false)) : botones(secundarias)}
          </div>
        </>
      )}

      {modo && editor?.onOcultar && escondidos.length > 0 && (
        <div className="bienvenida-ocultos">
          <span>Ocultos:</span>
          {escondidos.map((o) => (
            <span key={o.titulo} className="bienvenida-oculto">
              {texto(o.titulo)}
              <button
                type="button"
                onClick={async () => {
                  setError(null)
                  try {
                    await editor.onOcultar!(o.titulo, false)
                    setAcomodo((a) => a && [...a, o.titulo])
                  } catch (e) {
                    setError(`No se pudo restaurar: ${(e as Error).message}`)
                  }
                }}
              >
                Restaurar
              </button>
            </span>
          ))}
        </div>
      )}

      {editor && (
        <div className="bienvenida-disposicion">
          {error && <p className="bienvenida-disposicion-error">{error}</p>}
          {modo ? (
            <>
              <span className="bienvenida-disposicion-ayuda">
                Arrastra para ordenar · <Icono nombre="editar" /> cambia nombre, color e icono ·{' '}
                <Icono nombre="ocultar" /> oculta sin borrar
              </span>
              <button
                type="button"
                className="bienvenida-disposicion-boton"
                onClick={() => setAcomodo(null)}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="bienvenida-disposicion-boton principal"
                onClick={guardarOrden}
                disabled={guardando}
              >
                {guardando ? 'Guardando…' : 'Guardar orden'}
              </button>
            </>
          ) : (
            <>
              {editor.onCrear && (
                <button type="button" className="bienvenida-disposicion-boton" onClick={() => setCreando(true)}>
                  <Icono nombre="mas" />
                  Crear
                </button>
              )}
              <button type="button" className="bienvenida-disposicion-boton" onClick={entrar}>
                Modo editor
              </button>
            </>
          )}
        </div>
      )}

      {editor?.onCrear && creando && (
        <CrearElemento
          donde={tituloVisible}
          especial={editor.especial}
          ocupados={[...originales, ...escondidos, ...(secundarias ?? [])].flatMap((o) => [o.titulo, texto(o.titulo)])}
          onCrear={async (nombre, tipo) => {
            await editor.onCrear!(nombre, tipo)
            setCreando(false)
          }}
          onCerrar={() => setCreando(false)}
        />
      )}

      {porMover?.mover && (
        <MoverElemento
          boton={texto(porMover.titulo)}
          original={porMover.titulo}
          donde={tituloVisible}
          destinos={porMover.mover.destinos}
          onMover={async (menu) => {
            const o = porMover
            await o.mover!.onMover(menu)
            setPorMover(null)
            setAcomodo((a) => a && a.filter((x) => x !== o.titulo))
          }}
          onCerrar={() => setPorMover(null)}
        />
      )}

      {porEliminar && (
        <Confirmacion
          titulo="Eliminar botón"
          mensaje={`Se eliminará «${texto(porEliminar.titulo)}». Solo se puede si está vacío: una página sin botones, una tabla sin registros o un archivo sin archivo (ni en el borrador ni publicado). Esta acción no se puede deshacer. Si solo quieres que no se vea, usa el ojo.`}
          confirmar="Eliminar"
          peligro
          onConfirmar={async () => {
            const o = porEliminar
            setPorEliminar(null)
            setError(null)
            try {
              await o.onEliminar!()
              setAcomodo((a) => a && a.filter((t) => t !== o.titulo))
            } catch (e) {
              setError(`No se pudo eliminar: ${(e as Error).message}`)
            }
          }}
          onCancelar={() => setPorEliminar(null)}
        />
      )}

      {editor && editando !== null && (
        <EditarElemento
          tipo={editando === TITULO ? 'titulo' : 'boton'}
          original={original}
          actual={personalizacion?.get(editando)}
          onGuardar={(p, archivo) => editor.onGuardarElemento(editando, p, archivo)}
          onCerrar={() => setEditando(null)}
        />
      )}

      {editor && editandoFoto && (
        <EditarPortada
          titulo={tituloVisible}
          actual={fotoVisible ?? foto}
          original={foto}
          cambiada={rutaFoto !== null}
          // Se guarda como el icono del elemento FOTO; sin archivo (null) se vuelve a la original
          onGuardar={(archivo) =>
            editor.onGuardarElemento(FOTO, { texto: null, color: null, icono: null }, archivo)
          }
          onCerrar={() => setEditandoFoto(false)}
        />
      )}
    </main>
  )
}

export default Bienvenida
