import { useEffect, useState } from 'react'
import BarrasConteo from '../BarrasConteo/BarrasConteo'
import BarrasNivel from '../BarrasNivel/BarrasNivel'
import type { OpcionSelect } from '../CampoSelect/CampoSelect'
import Leyenda from '../Leyenda/Leyenda'
import MapaCalor from '../MapaCalor/MapaCalor'
import PanelVisual from '../PanelVisual/PanelVisual'
import TarjetaGrafica from '../TarjetaGrafica/TarjetaGrafica'
import TarjetaIndicador from '../TarjetaIndicador/TarjetaIndicador'
import { cargarDatosTabla } from '../../config/tablasPersonalizadas'
import { conteoPorValor, estadisticas, masRelacionados, porMes, resumenCruce, salidaDe } from '../../utils/resumenTabla'
import type { Fila } from '../../utils/resumenTabla'
import type { TablaPersonalizada } from '../../types/tablas'
import './InformacionTabla.css'

type Props = {
  tabla: TablaPersonalizada
  // Las tablas creadas (para nombrar los registros relacionados)
  tablas: TablaPersonalizada[]
  onVolver: () => void
  // Modo lectura: lo publicado; editor: su borrador
  publicados: boolean
}

const campo = (id: number) => `c${id}`
const cifra = (n: number) => n.toLocaleString('es-MX', { maximumFractionDigits: 2 })

// Información Visual de una tabla creada: se arma sola con sus columnas (cada tipo da su gráfica), sin
// configurar nada. Si la tabla tiene una lista de opciones, la primera sirve de filtro.
function InformacionTabla({ tabla, tablas, onVolver, publicados }: Props) {
  const [datos, setDatos] = useState<{ filas: Fila[]; relaciones: Record<string, OpcionSelect[]> } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filtro, setFiltro] = useState('')

  useEffect(() => {
    let vigente = true
    cargarDatosTabla(tabla, tablas, publicados)
      .then((d) => {
        if (!vigente) return
        setDatos(d)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [tabla, tablas, publicados])

  const columnas = tabla.columnas.filter((c) => !c.archivada)
  const columnaFiltro = columnas.find((c) => c.tipo === 'opciones')

  // Los registros que se grafican: todos o solo los del valor elegido en el filtro
  const vistas = !datos
    ? null
    : !columnaFiltro || filtro === ''
      ? datos.filas
      : datos.filas.filter((f) => String(f[campo(columnaFiltro.id)] ?? '') === filtro)

  const numericas = columnas.filter((c) => salidaDe(c) === 'numero')
  const categorias = columnas.filter((c) => salidaDe(c) === 'categoria')
  const cruces = columnas.filter((c) => salidaDe(c) === 'nivel')
  const fechas = columnas.filter((c) => salidaDe(c) === 'fecha')
  const relaciones = columnas.filter((c) => salidaDe(c) === 'relacion')
  const registros = `${tabla.nombreRegistro}${vistas?.length === 1 ? '' : 's'}`

  return (
    <PanelVisual
      matriz={tabla.nombre}
      onVolver={onVolver}
      publicados={publicados}
      filtro={
        columnaFiltro
          ? {
              etiqueta: columnaFiltro.nombre,
              todos: `Todos (${columnaFiltro.nombre})`,
              valor: filtro,
              opciones: columnaFiltro.opciones.map((o) => ({ valor: o, etiqueta: o })),
              onChange: setFiltro,
            }
          : undefined
      }
      error={error}
      cargando={!vistas}
      vacio={vistas?.length === 0 ? (filtro ? `No hay registros con «${filtro}».` : 'Todavía no hay registros.') : null}
    >
      {vistas && (
        <>
          <section className="panel-visual-indicadores" aria-label="Indicadores">
            <TarjetaIndicador etiqueta="Registros" valor={vistas.length} detalle={registros} />
            {numericas.slice(0, 3).map((c) => {
              const e = estadisticas(vistas, c)
              return (
                <TarjetaIndicador
                  key={c.id}
                  etiqueta={`${c.nombre} (total)`}
                  valor={e ? cifra(e.suma) : '—'}
                  detalle={
                    e
                      ? `promedio ${cifra(e.promedio)} · mín. ${cifra(e.minimo)} · máx. ${cifra(e.maximo)}`
                      : 'sin datos'
                  }
                  color="--accent"
                />
              )
            })}
          </section>

          {cruces.map((c) => {
            const r = resumenCruce(vistas, c, tabla.columnas)
            if (!r) return null
            return (
              <div className="panel-visual-par" key={c.id}>
                <TarjetaGrafica
                  titulo={`${c.nombre}: mapa de calor`}
                  descripcion={`Dónde se concentran los registros según ${r.ejeY.titulo.toLowerCase()} y ${r.ejeX.titulo.toLowerCase()}`}
                >
                  <MapaCalor
                    ejeY={r.ejeY}
                    ejeX={r.ejeX}
                    nivel={r.nivelEn}
                    conteo={r.enCelda}
                    singular={tabla.nombreRegistro}
                    plural={`${tabla.nombreRegistro}s`}
                  />
                </TarjetaGrafica>
                <TarjetaGrafica
                  titulo={`${c.nombre}: distribución`}
                  descripcion={`Cuántos registros hay en cada nivel (${r.evaluados} con los dos ejes llenos)`}
                  extra={<Leyenda elementos={r.niveles} />}
                >
                  <BarrasNivel niveles={r.niveles} conteo={r.conteo} total={r.evaluados} />
                </TarjetaGrafica>
              </div>
            )
          })}

          {(categorias.length > 0 || numericas.length > 3) && (
            <div className="informacion-tabla-rejilla">
              {categorias.map((c) => (
                <TarjetaGrafica key={c.id} titulo={c.nombre} descripcion="Cuántos registros hay de cada valor">
                  <BarrasConteo elementos={conteoPorValor(vistas, c)} />
                </TarjetaGrafica>
              ))}
              {numericas.slice(3).map((c) => {
                const e = estadisticas(vistas, c)
                return (
                  <TarjetaGrafica key={c.id} titulo={c.nombre} descripcion="Total, promedio, mínimo y máximo">
                    {e ? (
                      <dl className="informacion-tabla-cifras">
                        <dt>Total</dt>
                        <dd>{cifra(e.suma)}</dd>
                        <dt>Promedio</dt>
                        <dd>{cifra(e.promedio)}</dd>
                        <dt>Mínimo</dt>
                        <dd>{cifra(e.minimo)}</dd>
                        <dt>Máximo</dt>
                        <dd>{cifra(e.maximo)}</dd>
                      </dl>
                    ) : (
                      <p className="panel-visual-vacio">Sin datos.</p>
                    )}
                  </TarjetaGrafica>
                )
              })}
            </div>
          )}

          {(fechas.length > 0 || relaciones.length > 0) && (
            <div className="informacion-tabla-rejilla">
              {fechas.map((c) => {
                const meses = porMes(vistas, c)
                return (
                  <TarjetaGrafica
                    key={c.id}
                    titulo={`${c.nombre} por mes`}
                    descripcion="Registros de cada mes (los 12 más recientes)"
                  >
                    {meses.length ? (
                      <BarrasConteo elementos={meses} />
                    ) : (
                      <p className="panel-visual-vacio">Sin fechas.</p>
                    )}
                  </TarjetaGrafica>
                )
              })}
              {relaciones.map((c) => {
                const top = masRelacionados(vistas, c, datos?.relaciones[campo(c.id)] ?? [])
                return (
                  <TarjetaGrafica key={c.id} titulo={c.nombre} descripcion="Con qué registros se relacionan más">
                    {top.length ? (
                      <BarrasConteo elementos={top} />
                    ) : (
                      <p className="panel-visual-vacio">Sin relaciones.</p>
                    )}
                  </TarjetaGrafica>
                )
              })}
            </div>
          )}
        </>
      )}
    </PanelVisual>
  )
}

export default InformacionTabla
