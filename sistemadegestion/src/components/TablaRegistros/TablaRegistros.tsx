import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import BarraTabla, { type FiltroActivo, type OpcionFiltro } from '../BarraTabla/BarraTabla'
import FilaEdicion from '../FilaEdicion/FilaEdicion'
import FilaRegistro from '../FilaRegistro/FilaRegistro'
import Icono from '../Icono/Icono'
import { useCeldasTabla, type CeldasFila } from '../../hooks/useCeldasTabla'
import { useTitulosFijos } from '../../hooks/useTitulosFijos'
import { resaltadoHasta, type Resaltado } from '../../services/resaltado'
import { NUEVO } from '../../types/registros'
import type { Cambiar, Editando, Grupo, Registro } from '../../types/registros'
import { compararCeldas, normalizar } from '../../utils/textoCelda'
import { guardarOcultas, guardarVista, leerOcultas, leerVista } from '../../utils/vistaTabla'
import { crearXlsx, descargar } from '../../utils/xlsx'
import './TablaRegistros.css'

type Props<R extends Registro, B, C> = {
  // Nombre de la tabla en pantalla (para el archivo de Excel): "Matriz de Riesgos · Manufactura EPS"
  titulo: string
  // Identifica la tabla para recordar su búsqueda, filtros y orden al volver (sin ella no se recuerdan)
  clave?: string
  // Con qué se recuerdan las columnas ocultas (la sección: todas sus matrices comparten las suyas); sin ella, clave
  claveColumnas?: string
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
  // Cómo se resaltan las filas con cambios recientes (null: sin resaltar)
  resaltado?: Resaltado | null
}

type Orden = { columna: number; dir: 1 | -1 }

// Una columna se ofrece para filtrar si tiene de 2 a 30 valores distintos que se repiten (Tipo, Nivel, Proceso…),
// no si casi cada fila tiene el suyo (Evento, Causa) ni si son textos largos. Las escalas y los niveles siempre
// (aunque en una matriz chica casi cada fila tenga uno distinto)
const MAXIMO_VALORES = 30

const fecha = (d: Date) => d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

function TablaRegistros<R extends Registro, B, C>({
  titulo,
  clave,
  claveColumnas = clave,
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
  resaltado,
}: Props<R, B, C>) {
  const columnas = grupos.flatMap((g) => g.columnas)
  // Los títulos se quedan visibles bajo la franja superior al bajar por los registros
  const contenedor = useTitulosFijos<HTMLDivElement>()
  const { cuerpo, celdas } = useCeldasTabla(columnas.length)
  const conGrupos = grupos.some((g) => g.titulo)
  const totalColumnas = columnas.length + (editable ? 1 : 0)
  // Referencia para saber si el resaltado de una fila sigue vigente (al abrir la pantalla)
  const [ahora] = useState(() => Date.now())

  // Búsqueda, filtros y orden: los que tenía la tabla la última vez (columnas por título)
  const [guardada] = useState(() => (clave ? leerVista(clave) : null))
  const indice = (t: string) => columnas.findIndex((c) => c.titulo === t)
  const [busqueda, setBusqueda] = useState(guardada?.busqueda ?? '')
  const [filtros, setFiltros] = useState<FiltroActivo[]>(() =>
    (guardada?.filtros ?? []).flatMap((f) => (indice(f.columna) >= 0 ? [{ columna: indice(f.columna), valor: f.valor }] : [])),
  )
  const [soloCambios, setSoloCambios] = useState(guardada?.soloCambios ?? false)
  const [orden, setOrden] = useState<Orden | null>(() =>
    guardada?.orden && indice(guardada.orden.columna) >= 0
      ? { columna: indice(guardada.orden.columna), dir: guardada.orden.dir }
      : null,
  )
  const tituloDe = (i: number) => columnas[i]?.titulo ?? ''
  useEffect(() => {
    if (!clave) return
    guardarVista(clave, {
      busqueda,
      filtros: filtros.map((f) => ({ columna: tituloDe(f.columna), valor: f.valor })),
      soloCambios,
      orden: orden ? { columna: tituloDe(orden.columna), dir: orden.dir } : null,
    })
    // tituloDe cambia en cada dibujo; lo que importa guardar son estos cuatro
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, busqueda, filtros, soloCambios, orden])
  const [exportando, setExportando] = useState(false)

  // Columnas que quien mira decidió no ver (por título; la primera, N., siempre se ve). Mientras se agrega o edita
  // una fila se ven todas, para poder llenar cualquier campo
  const [ocultas, setOcultas] = useState<string[]>(() => (claveColumnas ? leerOcultas(claveColumnas) : []))
  useEffect(() => {
    if (claveColumnas) guardarOcultas(claveColumnas, ocultas)
  }, [claveColumnas, ocultas])
  const oculta = (i: number) => i > 0 && editando === null && ocultas.includes(columnas[i].titulo)
  const indicesOcultos = new Set(columnas.flatMap((_, i) => (oculta(i) ? [i] : [])))
  const visiblesDe = (g: Grupo<R, B, C>, desde: number) => g.columnas.filter((_, j) => !oculta(desde + j)).length
  const inicioDe = grupos.map((_, k) => grupos.slice(0, k).reduce((n, g) => n + g.columnas.length, 0))
  // Cuándo se imprimió (encabezado de la hoja impresa): se pone al abrir la impresión, también con Ctrl+P
  const [impreso, setImpreso] = useState(() => new Date())
  useEffect(() => {
    const antes = () => flushSync(() => setImpreso(new Date()))
    window.addEventListener('beforeprint', antes)
    return () => window.removeEventListener('beforeprint', antes)
  }, [])

  // Fila editada por una persona hace menos de lo que dura el resaltado
  function resaltadoDe(r: R) {
    if (!resaltado?.activo || !r.ultimo_cambio) return undefined
    const cambio = new Date(r.ultimo_cambio)
    const hasta = resaltadoHasta(cambio, resaltado)
    if (hasta.getTime() <= ahora && cambio.getTime() <= ahora) return undefined
    return { color: resaltado.color, titulo: `Con cambios el ${fecha(cambio)} (resaltada hasta el ${fecha(hasta)})` }
  }

  // ── Búsqueda, filtros y orden (con lo que se ve en cada celda)
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean)
  const porColumna = new Map<number, string[]>()
  for (const f of filtros) porColumna.set(f.columna, [...(porColumna.get(f.columna) ?? []), f.valor])

  function pasa(r: R, c: CeldasFila | undefined) {
    // La fila que se edita no se esconde (aunque deje de cumplir la búsqueda)
    if (r.id === editando) return true
    if (soloCambios && !resaltadoDe(r)) return false
    if (!c) return true
    if (palabras.length) {
      const texto = normalizar(c.textos.join(' '))
      if (!palabras.every((p) => texto.includes(p))) return false
    }
    for (const [col, valores] of porColumna) if (!valores.includes(c.filtros[col] ?? '')) return false
    return true
  }

  const ordenados = orden
    ? [...registros].sort(
        (a, b) =>
          compararCeldas(
            celdas.get(a.id)?.textos[orden.columna] ?? '',
            celdas.get(b.id)?.textos[orden.columna] ?? '',
            orden.dir,
          ) || a.id - b.id,
      )
    : registros
  const visibles = new Set(ordenados.filter((r) => pasa(r, celdas.get(r.id))).map((r) => r.id))
  const conCambios = registros.filter((r) => resaltadoDe(r)).length
  const filtrando = palabras.length > 0 || filtros.length > 0 || soloCambios

  // Columnas para filtrar y sus valores (de todas las filas, no solo las que se ven)
  const opciones: OpcionFiltro[] = columnas.flatMap((col, i) => {
    if (oculta(i)) return []
    const valores = new Set<string>()
    for (const r of registros) {
      const v = celdas.get(r.id)?.filtros[i]
      if (v && v !== '—') valores.add(v)
    }
    const lista = [...valores]
    const categorica =
      /\bcol-(escala|nivel)\b/.test(col.className ?? '') || registros.some((r) => celdas.get(r.id)?.niveles[i])
    const repetidos = categorica || lista.length <= Math.max(2, registros.length * 0.6)
    const cortos = lista.every((v) => v.length <= 80)
    if (lista.length < 2 || lista.length > MAXIMO_VALORES || !repetidos || !cortos) return []
    return [{ columna: i, titulo: col.titulo, valores: lista.sort((a, b) => compararCeldas(a, b, 1)) }]
  })

  const conteo = [
    filtrando ? `Mostrando ${visibles.size} de ${plural(registros.length, 'registro', 'registros')}` : plural(registros.length, 'registro', 'registros'),
    conCambios > 0 ? plural(conCambios, 'con cambios recientes', 'con cambios recientes') : null,
  ]
    .filter(Boolean)
    .join(' · ')

  function ordenar(i: number) {
    // Primer clic: de menor a mayor; segundo: de mayor a menor; tercero: como estaba
    setOrden((o) => (o?.columna !== i ? { columna: i, dir: 1 } : o.dir === 1 ? { columna: i, dir: -1 } : null))
  }

  function limpiar() {
    setBusqueda('')
    setFiltros([])
    setSoloCambios(false)
  }

  function exportar() {
    setExportando(true)
    try {
      const filas = ordenados
        .filter((r) => visibles.has(r.id))
        .map((r) => {
          const c = celdas.get(r.id)
          return columnas.flatMap((_, i) =>
            oculta(i) ? [] : [{ texto: c?.textos[i] ?? '', fondo: c?.colores[i] ?? null, nota: c?.notas[i] ?? null }],
          )
        })
      const hoy = new Date()
      const archivo = crearXlsx({
        nombre: titulo,
        titulo,
        subtitulo: [
          `Exportado el ${fecha(hoy)} a las ${hoy.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`,
          editable ? 'borrador (incluye lo que aún no se publica)' : 'lo publicado',
          filtrando ? `con búsqueda o filtros: ${filas.length} de ${registros.length} registros` : `${filas.length} registros`,
        ].join(' · '),
        grupos: conGrupos
          ? grupos
              .map((g, k) => ({ titulo: g.titulo, columnas: visiblesDe(g, inicioDe[k]) }))
              .filter((g) => g.columnas > 0)
          : [],
        columnas: columnas.filter((_, i) => !oculta(i)).map((c) => c.titulo),
        filas,
      })
      const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
      descargar(archivo, `${titulo.replace(/[\\/:*?"<>|]/g, '-')} ${dia}.xlsx`)
    } finally {
      setExportando(false)
    }
  }

  // Lo que se aplicó a la tabla, para la hoja impresa: "Búsqueda: «sale» · Tipo: Calidad · Ordenado por Fecha…"
  const aplicado = [
    palabras.length ? `Búsqueda: «${busqueda.trim()}»` : null,
    ...[...porColumna].map(([col, valores]) => `${tituloDe(col)}: ${valores.join(', ')}`),
    soloCambios ? 'Solo con cambios recientes' : null,
    indicesOcultos.size ? `Columnas ocultas: ${[...indicesOcultos].map(tituloDe).join(', ')}` : null,
    orden ? `Ordenado por ${tituloDe(orden.columna)} (${orden.dir === 1 ? 'de menor a mayor' : 'de mayor a menor'})` : null,
  ].filter(Boolean)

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

  // Título de una columna: botón para ordenar por ella
  function tituloColumna(i: number) {
    const c = columnas[i]
    const dir = orden?.columna === i ? orden.dir : 0
    return (
      <th
        key={c.titulo}
        hidden={oculta(i)}
        aria-sort={dir === 1 ? 'ascending' : dir === -1 ? 'descending' : undefined}
        className={dir ? 'ordenada' : undefined}
      >
        <button
          type="button"
          className="orden-columna"
          title={dir === 1 ? 'Ordenado de menor a mayor' : dir === -1 ? 'Ordenado de mayor a menor' : 'Ordenar'}
          onClick={() => ordenar(i)}
        >
          {c.titulo}
          <Icono nombre={dir === 1 ? 'ascendente' : dir === -1 ? 'descendente' : 'ordenar'} />
        </button>
      </th>
    )
  }

  return (
    <section className="tabla-registros">
      {sugerencias.map(([id, valores]) => (
        <datalist key={id} id={id}>
          {valores.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ))}

      {cat && (
        <BarraTabla
          busqueda={busqueda}
          onBusqueda={setBusqueda}
          opciones={opciones}
          filtros={filtros}
          onAgregarFiltro={(f) => setFiltros((fs) => [...fs, f])}
          onQuitarFiltro={(i) => setFiltros((fs) => fs.filter((_, j) => j !== i))}
          conCambios={conCambios}
          soloCambios={soloCambios}
          onSoloCambios={setSoloCambios}
          onLimpiar={limpiar}
          conteo={conteo}
          onExportar={exportar}
          exportando={exportando}
          onImprimir={() => window.print()}
          columnas={columnas.slice(1).map((c, j) => ({ titulo: c.titulo, oculta: ocultas.includes(c.titulo), indice: j + 1 }))}
          columnasBloqueadas={editando !== null}
          onColumna={(t, ocultar) => setOcultas((o) => (ocultar ? [...o.filter((x) => x !== t), t] : o.filter((x) => x !== t)))}
          onTodasLasColumnas={() => setOcultas([])}
        />
      )}

      {/* Solo en la hoja impresa: qué tabla es, cuándo se imprimió y con qué búsqueda, filtros y orden */}
      <header className="tabla-impresion">
        <h1>{titulo}</h1>
        <p>
          Impreso el {fecha(impreso)} a las {impreso.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          {' · '}
          {editable ? 'borrador (incluye lo que aún no se publica)' : 'lo publicado'}
          {' · '}
          {conteo}
        </p>
        {aplicado.length > 0 && <p>{aplicado.join(' · ')}</p>}
      </header>

      <div className="tabla-contenedor" ref={contenedor}>
        <table className="matriz">
          <thead>
            {conGrupos && (
              <tr>
                {grupos.map((g, k) => {
                  const n = visiblesDe(g, inicioDe[k])
                  return n ? (
                    <th key={g.titulo} colSpan={n} className="grupo">
                      {g.titulo}
                    </th>
                  ) : null
                })}
                {editable && (
                  <th rowSpan={2} className="grupo acciones-th">
                    Acciones
                  </th>
                )}
              </tr>
            )}
            <tr>
              {columnas.map((_, i) => tituloColumna(i))}
              {!conGrupos && editable && <th className="acciones-th">Acciones</th>}
            </tr>
          </thead>
          <tbody ref={cuerpo}>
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
            {cat && registros.length > 0 && visibles.size === 0 && (
              <tr>
                <td colSpan={totalColumnas} className="centro vacio">
                  Ningún registro coincide con la búsqueda o los filtros.{' '}
                  <button type="button" className="tabla-limpiar" onClick={limpiar}>
                    Quitar búsqueda y filtros
                  </button>
                </td>
              </tr>
            )}
            {cat &&
              ordenados.map((r) =>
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
                    resaltado={resaltadoDe(r)}
                    oculta={!visibles.has(r.id)}
                    columnasOcultas={indicesOcultos}
                  />
                ),
              )}
            {cat && editando === NUEVO && filaEdicion(cat)}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default TablaRegistros
