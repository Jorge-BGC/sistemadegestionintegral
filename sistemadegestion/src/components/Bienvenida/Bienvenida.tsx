import { useState } from 'react'
import type { DragEvent, KeyboardEvent } from 'react'
import BotonIcono from '../BotonIcono/BotonIcono'
import EditarElemento from '../EditarElemento/EditarElemento'
import Icono from '../Icono/Icono'
import { TITULO, ordenarPor, urlIcono } from '../../services/disposicion'
import type { Personalizacion } from '../../services/disposicion'
import { estiloColor } from '../../utils/color'
import './Bienvenida.css'

export type OpcionInicio = {
  // Nombre original del botón: también identifica al botón para su orden y su personalización
  titulo: string
  onAbrir: () => void
}

type Props = {
  titulo: string
  opciones: OpcionInicio[]
  // Opciones aparte, debajo de una línea separadora (p. ej. Información Visual)
  secundarias?: OpcionInicio[]
  // Sin onVolver es la portada; con onVolver es un submenú
  onVolver?: () => void
  // Orden guardado de los botones (nombres originales); los que no estén van al final en su orden original
  orden?: string[]
  // Nombre y color de cada botón y texto del título (TITULO), si se cambiaron
  personalizacion?: Map<string, Personalizacion>
  // Solo editores: "Modo editor" (ordenar arrastrando y editar con el lápiz) y cómo guardar
  editor?: {
    // null = volver al orden original
    onGuardarOrden: (claves: string[] | null) => Promise<void>
    onGuardarElemento: (elemento: string, p: Personalizacion, archivo: File | null) => Promise<void>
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
function Bienvenida({ titulo, opciones: originales, secundarias, onVolver, orden, personalizacion, editor }: Props) {
  const opciones = ordenarPor(originales, orden)
  // Orden que se está acomodando; null = fuera del modo editor
  const [acomodo, setAcomodo] = useState<string[] | null>(null)
  const [arrastrado, setArrastrado] = useState<string | null>(null)
  // Elemento con el modal de edición abierto (nombre original del botón o TITULO)
  const [editando, setEditando] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const modo = acomodo !== null

  const texto = (clave: string) => personalizacion?.get(clave)?.texto ?? clave
  const color = (clave: string) => personalizacion?.get(clave)?.color ?? null
  // Icono a la izquierda del nombre (decorativo: el nombre ya dice qué es)
  const icono = (clave: string) => {
    const ruta = personalizacion?.get(clave)?.icono
    return ruta ? <img className="bienvenida-icono" src={urlIcono(ruta)} alt="" /> : null
  }
  const tituloVisible = personalizacion?.get(TITULO)?.texto ?? titulo
  const porClave = new Map([...originales, ...(secundarias ?? [])].map((o) => [o.titulo, o]))

  const botones = (os: OpcionInicio[]) =>
    os.map((o) => (
      <button key={o.titulo} type="button" className="bienvenida-boton" style={estiloColor(color(o.titulo))} onClick={o.onAbrir}>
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
    if (iguales(acomodo, opciones.map((o) => o.titulo))) {
      setAcomodo(null)
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await editor.onGuardarOrden(iguales(acomodo, originales.map((o) => o.titulo)) ? null : acomodo)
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
    const paso = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0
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

  // En modo editor: cada botón con su lápiz; los principales además se arrastran
  const item = (clave: string, arrastrable: boolean) => (
    <div
      key={clave}
      data-clave={clave}
      className={['bienvenida-item', arrastrable ? 'arrastrable' : '', clave === arrastrado ? 'arrastrando' : ''].join(' ').trim()}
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
    </div>
  )

  const original = editando === TITULO ? titulo : (porClave.get(editando ?? '')?.titulo ?? '')

  return (
    <main className={modo ? 'bienvenida modo-editor' : 'bienvenida'}>
      {onVolver && (
        <div className="bienvenida-volver">
          <BotonIcono icono="atras" titulo="Volver" onClick={onVolver} disabled={modo} />
        </div>
      )}

      <div className="bienvenida-titulo">
        <h1>{tituloVisible}</h1>
        {modo && lapiz(TITULO, 'el título')}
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

      {editor && (
        <div className="bienvenida-disposicion">
          {error && <p className="bienvenida-disposicion-error">{error}</p>}
          {modo ? (
            <>
              <span className="bienvenida-disposicion-ayuda">
                Arrastra para ordenar · <Icono nombre="editar" /> cambia nombre, color e icono
              </span>
              <button type="button" className="bienvenida-disposicion-boton" onClick={() => setAcomodo(null)} disabled={guardando}>
                Cancelar
              </button>
              <button type="button" className="bienvenida-disposicion-boton principal" onClick={guardarOrden} disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar orden'}
              </button>
            </>
          ) : (
            <button type="button" className="bienvenida-disposicion-boton" onClick={entrar}>
              Modo editor
            </button>
          )}
        </div>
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
    </main>
  )
}

export default Bienvenida
