import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { OpcionSelect } from '../CampoSelect/CampoSelect'
import './CampoBuscable.css'

type Props = {
  valor: string
  opciones: OpcionSelect[]
  onChange: (valor: string) => void
  etiqueta: string
  deshabilitado?: boolean
  // Texto de ayuda cuando está vacío (por defecto "Escribe para buscar…")
  vacio?: string
  // Texto libre: se puede escribir cualquier cosa; la lista solo sugiere (p. ej. causas de riesgos)
  libre?: boolean
}

// Sin acentos ni mayúsculas, para buscar "energia" y encontrar "Consumo de energía"
const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

// Lista con búsqueda: se escribe para filtrar (autocompletado) o se abre la lista completa con la flecha.
// Normal: solo acepta valores del catálogo; si lo escrito no coincide con una opción, al salir vuelve al
// valor anterior. Con "libre": lo escrito se guarda tal cual y la lista solo sugiere.
// La lista se muestra como "popover" (capa superior) para que no la recorten la tabla ni los modales.
function CampoBuscable({
  valor,
  opciones,
  onChange,
  etiqueta,
  deshabilitado,
  vacio = 'Escribe para buscar…',
  libre = false,
}: Props) {
  const etiquetaDe = (v: string) => opciones.find((o) => o.valor === v)?.etiqueta ?? v
  const [texto, setTexto] = useState(etiquetaDe(valor))
  const [abierta, setAbierta] = useState(false)
  // true mientras se escribe: filtra; false al abrir con la flecha: muestra todo
  const [filtrando, setFiltrando] = useState(false)
  const [activa, setActiva] = useState(0)
  const campo = useRef<HTMLInputElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const id = useId()
  // Última posición real del puntero: el navegador dispara eventos de "entrar" cuando la lista aparece
  // bajo un puntero quieto; solo un movimiento real marca una opción (si no, Enter elegiría sin querer)
  const puntero = useRef<{ x: number; y: number } | null>(null)

  // Si el valor cambia desde fuera (p. ej. se limpia el impacto al cambiar el aspecto), se refleja
  const [valorVisto, setValorVisto] = useState(valor)
  if (valor !== valorVisto) {
    setValorVisto(valor)
    setTexto(etiquetaDe(valor))
  }

  const busqueda = normalizar(texto)
  const visibles = filtrando && busqueda ? opciones.filter((o) => normalizar(o.etiqueta).includes(busqueda)) : opciones

  function abrir(conFiltro: boolean) {
    if (deshabilitado) return
    setFiltrando(conFiltro)
    setActiva(Math.max(0, conFiltro ? 0 : opciones.findIndex((o) => o.valor === valor)))
    setAbierta(true)
  }

  function elegir(o: OpcionSelect) {
    setTexto(o.etiqueta)
    setAbierta(false)
    if (o.valor !== valor) onChange(o.valor)
  }

  // Al salir: lo escrito debe ser una opción (exacta, sin importar acentos); vacío = sin valor.
  // En modo libre lo escrito ya se guardó al teclear.
  function confirmar() {
    setAbierta(false)
    if (libre) return
    if (!busqueda) {
      if (valor !== '') onChange('')
      setTexto('')
      return
    }
    const exacta = opciones.find((o) => normalizar(o.etiqueta) === busqueda)
    if (exacta) elegir(exacta)
    else setTexto(etiquetaDe(valor))
  }

  function tecla(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!abierta) return abrir(false)
      const paso = e.key === 'ArrowDown' ? 1 : -1
      setActiva((i) => {
        if (!visibles.length) return -1
        if (i < 0) return paso > 0 ? 0 : visibles.length - 1
        return (i + paso + visibles.length) % visibles.length
      })
      return
    }
    if (!abierta) return
    // Con la lista abierta, Enter y Escape son de la lista (no guardan ni cancelan la fila)
    if (e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      // Libre sin sugerencia marcada: Enter solo cierra la lista y deja lo escrito
      if (visibles[activa]) elegir(visibles[activa])
      else setAbierta(false)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setAbierta(false)
      if (!libre) setTexto(etiquetaDe(valor))
    }
  }

  // La lista va en la capa superior, alineada bajo el campo; se recoloca al desplazar o redimensionar
  useLayoutEffect(() => {
    const ul = lista.current
    const input = campo.current
    if (!ul || !input) return
    if (!abierta) {
      if (ul.matches(':popover-open')) ul.hidePopover()
      return
    }
    const colocar = () => {
      const r = input.getBoundingClientRect()
      const abajo = window.innerHeight - r.bottom
      const alto = Math.min(280, Math.max(abajo, r.top) - 12)
      ul.style.left = `${r.left}px`
      ul.style.minWidth = `${r.width}px`
      ul.style.maxHeight = `${alto}px`
      // Si no cabe abajo, se abre hacia arriba
      if (abajo < 160 && r.top > abajo) {
        ul.style.top = ''
        ul.style.bottom = `${window.innerHeight - r.top + 4}px`
      } else {
        ul.style.bottom = ''
        ul.style.top = `${r.bottom + 4}px`
      }
    }
    if (!ul.matches(':popover-open')) ul.showPopover()
    colocar()
    window.addEventListener('scroll', colocar, true)
    window.addEventListener('resize', colocar)
    return () => {
      window.removeEventListener('scroll', colocar, true)
      window.removeEventListener('resize', colocar)
    }
  }, [abierta, visibles.length])

  // La opción activa siempre a la vista dentro de la lista
  useEffect(() => {
    if (abierta) lista.current?.querySelector('[data-activa="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [abierta, activa])

  return (
    <div className={deshabilitado ? 'campo-buscable deshabilitado' : 'campo-buscable'}>
      <input
        ref={campo}
        type="text"
        className="campo-buscable-texto"
        value={texto}
        // Texto completo al pasar el puntero (en columnas angostas se recorta)
        title={texto || undefined}
        placeholder={vacio}
        disabled={deshabilitado}
        role="combobox"
        aria-label={etiqueta}
        aria-expanded={abierta}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={abierta && visibles[activa] ? `${id}-${activa}` : undefined}
        autoComplete="off"
        onChange={(e) => {
          setTexto(e.target.value)
          if (libre) onChange(e.target.value)
          setFiltrando(true)
          // Libre: ninguna sugerencia marcada hasta usar las flechas (Enter no reemplaza lo escrito)
          setActiva(libre ? -1 : 0)
          setAbierta(true)
        }}
        onFocus={(e) => e.target.select()}
        onBlur={confirmar}
        onKeyDown={tecla}
      />
      <button
        type="button"
        className="campo-buscable-flecha"
        tabIndex={-1}
        disabled={deshabilitado}
        aria-label={`Ver todas las opciones de ${etiqueta}`}
        // mousedown: que el campo no pierda el foco (y no se cierre la lista) al pulsar la flecha
        onMouseDown={(e) => {
          e.preventDefault()
          if (abierta) setAbierta(false)
          else {
            campo.current?.focus()
            abrir(false)
          }
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <ul ref={lista} id={id} role="listbox" aria-label={etiqueta} className="campo-buscable-lista" popover="manual">
        {visibles.length === 0 && <li className="campo-buscable-sin">Sin coincidencias</li>}
        {visibles.map((o, i) => {
          // Encabezado de grupo cuando cambia respecto a la opción anterior (Adversos / Benéficos)
          const encabezado = o.grupo && o.grupo !== visibles[i - 1]?.grupo ? o.grupo : null
          return [
            encabezado && (
              <li key={`g-${encabezado}`} className="campo-buscable-grupo" role="presentation">
                {encabezado}
              </li>
            ),
            <li
              key={o.valor}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.valor === valor}
              data-activa={i === activa}
              className="campo-buscable-opcion"
              onMouseDown={(e) => {
                e.preventDefault() // que el campo no pierda el foco antes de elegir
                elegir(o)
              }}
              onMouseMove={(e) => {
                const antes = puntero.current
                puntero.current = { x: e.clientX, y: e.clientY }
                if (antes && (antes.x !== e.clientX || antes.y !== e.clientY) && i !== activa) setActiva(i)
              }}
            >
              {o.etiqueta}
            </li>,
          ]
        })}
      </ul>
    </div>
  )
}

export default CampoBuscable
