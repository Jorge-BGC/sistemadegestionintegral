import { useEffect, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import {
  leerPublicaciones,
  LIMITE_PUBLICACIONES,
  SinBitacora,
  type CambioPublicado,
  type Publicacion,
} from '../../services/publicaciones'
import { usuarioDe } from '../../utils/usuario'
import './BitacoraPublicaciones.css'

type Props = {
  // Nombre legible de cada tabla del borrador ("riesgos" → "Matriz de Riesgos", "tp_7" → su nombre)
  nombres: Record<string, string>
}

// Lo que no son matrices ni tablas creadas: documentos, menús y contactos
const FIJOS: Record<string, string> = {
  riesgos: 'Matriz de Riesgos',
  oportunidades: 'Evaluación de Oportunidades',
  aspectos_ambientales: 'Matriz de Aspectos e Impactos Ambientales',
  politica_integral: 'Política Integral',
  mision_vision_valores: 'Misión, Visión y Valores',
  certificados: 'Certificados',
  disposicion_menus: 'Orden de los botones',
  personalizacion_menus: 'Nombres, colores e iconos de los botones',
  partes_interesadas: 'Partes Interesadas',
  archivos_creados: 'Archivos de botones creados',
  botones_ocultos: 'Botones ocultos',
  contactos_sitio: 'Correos de contacto',
}

const TIPOS: Record<string, string> = { menu: 'Página nueva', tabla: 'Tabla nueva', archivo: 'Archivo nuevo' }

// Números que se muestran de cada grupo (el resto, «y N más»)
const NUMEROS_VISIBLES = 15

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'full', timeStyle: 'short' }).replace(/^./, (c) => c.toUpperCase())

function numeros(ids: number[]) {
  const vistos = ids.slice(0, NUMEROS_VISIBLES).map((n) => `N. ${n}`).join(', ')
  return ids.length > NUMEROS_VISIBLES ? `${vistos} y ${ids.length - NUMEROS_VISIBLES} más` : vistos
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

function Cambio({ c, nombres }: { c: CambioPublicado; nombres: Record<string, string> }) {
  if ('nuevo' in c) {
    return (
      <li>
        <span className="bitacora-que">{TIPOS[c.nuevo] ?? 'Botón nuevo'}:</span> {c.nombre}
      </li>
    )
  }
  const nombre = nombres[c.tabla] ?? FIJOS[c.tabla] ?? (c.tabla.startsWith('tp_') ? 'Tabla eliminada' : c.tabla)
  if (!('altas' in c)) {
    return (
      <li>
        <span className="bitacora-que">{nombre}:</span> con cambios
      </li>
    )
  }
  const grupos = [
    { ids: c.altas, texto: plural(c.altas.length, 'alta', 'altas') },
    { ids: c.cambios, texto: plural(c.cambios.length, 'cambio', 'cambios') },
    { ids: c.borrados, texto: plural(c.borrados.length, 'borrado', 'borrados') },
  ].filter((g) => g.ids.length > 0)
  return (
    <li>
      <span className="bitacora-que">{nombre}:</span>
      <ul className="bitacora-grupos">
        {grupos.map((g) => (
          <li key={g.texto}>
            {g.texto} <span className="bitacora-numeros">({numeros(g.ids)})</span>
          </li>
        ))}
      </ul>
    </li>
  )
}

// Bitácora de publicaciones (solo editores): cada "Publicar Cambios", quién lo hizo, cuándo y qué se publicó
function BitacoraPublicaciones({ nombres }: Props) {
  const [lista, setLista] = useState<Publicacion[] | null>(null)
  const [hayMas, setHayMas] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sinBitacora, setSinBitacora] = useState(false)

  useEffect(() => {
    let vigente = true
    leerPublicaciones()
      .then((p) => {
        if (!vigente) return
        setLista(p)
        setHayMas(p.length === LIMITE_PUBLICACIONES)
      })
      .catch((e: Error) => {
        if (!vigente) return
        if (e instanceof SinBitacora) setSinBitacora(true)
        else setError(e.message)
      })
    return () => {
      vigente = false
    }
  }, [])

  async function cargarMas() {
    if (!lista) return
    setCargando(true)
    try {
      const mas = await leerPublicaciones(lista.length)
      setLista([...lista, ...mas.filter((p) => !lista.some((x) => x.id === p.id))])
      setHayMas(mas.length === LIMITE_PUBLICACIONES)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCargando(false)
    }
  }

  if (sinBitacora) {
    return <p className="bitacora-vacio">La bitácora de publicaciones todavía no está activa en la base de datos.</p>
  }

  return (
    <div className="bitacora-publicaciones">
      <p className="bitacora-contexto">
        Cada vez que alguien pulsa <b>Publicar Cambios</b>: quién, cuándo y qué vieron los visitantes a partir de ese
        momento. Los números son los de cada registro (N.).
      </p>
      {error && <Alerta>No se pudo cargar la bitácora — {error}</Alerta>}
      {!lista && !error && <p className="bitacora-vacio">Cargando…</p>}
      {lista && lista.length === 0 && <p className="bitacora-vacio">Todavía no hay publicaciones registradas.</p>}
      {lista && lista.length > 0 && (
        <ol className="bitacora-lista">
          {lista.map((p) => (
            <li key={p.id} className="bitacora-publicacion">
              <header>
                <time dateTime={p.fecha}>{fechaHora(p.fecha)}</time>
                <span className="bitacora-quien">{p.usuario ? `por ${usuarioDe(p.usuario)}` : 'sin usuario'}</span>
              </header>
              <ul className="bitacora-cambios">
                {p.cambios.map((c, i) => (
                  <Cambio key={i} c={c} nombres={nombres} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      {lista && hayMas && (
        <button type="button" className="bitacora-mas" disabled={cargando} onClick={() => void cargarMas()}>
          {cargando ? 'Cargando…' : 'Cargar más'}
        </button>
      )}
    </div>
  )
}

export default BitacoraPublicaciones
