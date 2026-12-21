import { useEffect, useRef, useState } from 'react'
import Icono from '../Icono/Icono'
import './BarraTabla.css'

export type OpcionFiltro = { columna: number; titulo: string; valores: string[] }
export type FiltroActivo = { columna: number; valor: string }

type Props = {
  busqueda: string
  onBusqueda: (texto: string) => void
  // Columnas por las que se puede filtrar (con pocos valores distintos) y sus valores
  opciones: OpcionFiltro[]
  filtros: FiltroActivo[]
  onAgregarFiltro: (f: FiltroActivo) => void
  onQuitarFiltro: (i: number) => void
  // Filas con cambios recientes (0: no se ofrece el filtro)
  conCambios: number
  soloCambios: boolean
  onSoloCambios: (v: boolean) => void
  onLimpiar: () => void
  // "Mostrando 3 de 6 registros · 1 con cambios recientes"
  conteo: string
  onExportar: () => void
  exportando: boolean
  // Hoja para imprimir o guardar en PDF (con la búsqueda, los filtros y el orden aplicados)
  onImprimir: () => void
  // Columnas que se pueden ocultar (todas menos la primera) y si cada una está oculta
  columnas: { titulo: string; oculta: boolean; indice: number }[]
  // Con una fila en edición se ven todas las columnas: no se pueden cambiar
  columnasBloqueadas: boolean
  onColumna: (titulo: string, ocultar: boolean) => void
  onTodasLasColumnas: () => void
}

// Arriba de una tabla de registros: buscar, filtrar, cuántos hay, exportar a Excel e imprimir
function BarraTabla({
  busqueda,
  onBusqueda,
  opciones,
  filtros,
  onAgregarFiltro,
  onQuitarFiltro,
  conCambios,
  soloCambios,
  onSoloCambios,
  onLimpiar,
  conteo,
  onExportar,
  exportando,
  onImprimir,
  columnas,
  columnasBloqueadas,
  onColumna,
  onTodasLasColumnas,
}: Props) {
  // Lista de columnas abierta; se cierra con un clic fuera o con Escape
  const [eligiendo, setEligiendo] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!eligiendo) return
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setEligiendo(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEligiendo(false)
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [eligiendo])
  const cuantasOcultas = columnas.filter((c) => c.oculta).length
  // Columna elegida en "Filtrar por…", mientras se elige su valor
  const [columna, setColumna] = useState<number | null>(null)
  const elegida = opciones.find((o) => o.columna === columna)
  const hayAlgo = busqueda.trim() !== '' || filtros.length > 0 || soloCambios

  return (
    <div className="barra-tabla">
      <div className="barra-tabla-fila">
        <label className="barra-tabla-buscar">
          <Icono nombre="buscar" />
          <input
            type="search"
            value={busqueda}
            placeholder="Buscar en la tabla…"
            aria-label="Buscar en la tabla"
            onChange={(e) => onBusqueda(e.target.value)}
          />
        </label>

        {opciones.length > 0 && (
          <div className="barra-tabla-filtrar">
            <Icono nombre="filtro" />
            <select
              aria-label="Filtrar por columna"
              value={columna ?? ''}
              onChange={(e) => setColumna(e.target.value === '' ? null : Number(e.target.value))}
            >
              <option value="">Filtrar por…</option>
              {opciones.map((o) => (
                <option key={o.columna} value={o.columna}>
                  {o.titulo}
                </option>
              ))}
            </select>
            {elegida && (
              <select
                aria-label={`Valor de ${elegida.titulo}`}
                value=""
                autoFocus
                onChange={(e) => {
                  onAgregarFiltro({ columna: elegida.columna, valor: e.target.value })
                  setColumna(null)
                }}
              >
                <option value="" disabled>
                  Elige…
                </option>
                {elegida.valores
                  .filter((v) => !filtros.some((f) => f.columna === elegida.columna && f.valor === v))
                  .map((v) => (
                    <option key={v} value={v}>
                      {v.length > 70 ? `${v.slice(0, 70)}…` : v}
                    </option>
                  ))}
              </select>
            )}
          </div>
        )}

        {conCambios > 0 && (
          <label className="barra-tabla-cambios">
            <input type="checkbox" checked={soloCambios} onChange={(e) => onSoloCambios(e.target.checked)} />
            Solo con cambios recientes
          </label>
        )}

        {columnas.length > 0 && (
          <div className="barra-tabla-columnas" ref={caja}>
            <button
              type="button"
              className={cuantasOcultas ? 'barra-tabla-columnas-boton con-ocultas' : 'barra-tabla-columnas-boton'}
              aria-expanded={eligiendo}
              disabled={columnasBloqueadas}
              title={
                columnasBloqueadas
                  ? 'Mientras se agrega o edita una fila se ven todas las columnas'
                  : 'Elegir qué columnas se ven (solo en este navegador)'
              }
              onClick={() => setEligiendo((e) => !e)}
            >
              <Icono nombre="columnas" />
              {cuantasOcultas ? `Columnas (${cuantasOcultas} ${cuantasOcultas === 1 ? 'oculta' : 'ocultas'})` : 'Columnas'}
            </button>
            {eligiendo && !columnasBloqueadas && (
              <div className="barra-tabla-columnas-lista" role="group" aria-label="Columnas que se ven">
                <p>Columnas que se ven (solo en este navegador):</p>
                {columnas.map((c) => (
                  <label key={c.indice}>
                    <input type="checkbox" checked={!c.oculta} onChange={(e) => onColumna(c.titulo, !e.target.checked)} />
                    {c.titulo}
                  </label>
                ))}
                <button type="button" className="barra-tabla-limpiar" disabled={!cuantasOcultas} onClick={onTodasLasColumnas}>
                  Mostrar todas
                </button>
              </div>
            )}
          </div>
        )}

        <div className="barra-tabla-derecha">
          <span className="barra-tabla-conteo" role="status">
            {conteo}
          </span>
          <button
            type="button"
            className="barra-tabla-exportar"
            disabled={exportando}
            title="Descarga lo que se muestra (con la búsqueda, los filtros y el orden aplicados)"
            onClick={onExportar}
          >
            <Icono nombre="descargar" />
            Exportar a Excel
          </button>
          <button
            type="button"
            className="barra-tabla-exportar"
            title="Imprime o guarda en PDF lo que se muestra, sin botones (con la búsqueda, los filtros y el orden aplicados)"
            onClick={onImprimir}
          >
            <Icono nombre="imprimir" />
            Imprimir
          </button>
        </div>
      </div>

      {hayAlgo && (
        <div className="barra-tabla-fila barra-tabla-activos">
          {filtros.map((f, i) => (
            <span key={`${f.columna}-${f.valor}`} className="barra-tabla-chip">
              <span>
                {opciones.find((o) => o.columna === f.columna)?.titulo ?? 'Columna'}: <b>{f.valor}</b>
              </span>
              <button type="button" aria-label={`Quitar el filtro ${f.valor}`} onClick={() => onQuitarFiltro(i)}>
                <Icono nombre="cancelar" />
              </button>
            </span>
          ))}
          <button type="button" className="barra-tabla-limpiar" onClick={onLimpiar}>
            Quitar búsqueda y filtros
          </button>
        </div>
      )}
    </div>
  )
}

export default BarraTabla
