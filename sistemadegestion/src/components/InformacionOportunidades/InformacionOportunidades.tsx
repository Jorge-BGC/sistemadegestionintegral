import { useEffect, useMemo, useState } from 'react'
import BarraProporcion from '../BarraProporcion/BarraProporcion'
import BarrasNivel from '../BarrasNivel/BarrasNivel'
import Leyenda from '../Leyenda/Leyenda'
import MapaCalor from '../MapaCalor/MapaCalor'
import NivelesPorGrupo from '../NivelesPorGrupo/NivelesPorGrupo'
import PanelVisual from '../PanelVisual/PanelVisual'
import TablaDestacados from '../TablaDestacados/TablaDestacados'
import TarjetaGrafica from '../TarjetaGrafica/TarjetaGrafica'
import TarjetaIndicador from '../TarjetaIndicador/TarjetaIndicador'
import { CRITERIOS } from '../../config/criterios'
import { cargarCatalogosOportunidades, listarTodasOportunidades } from '../../services/oportunidades'
import { formatoFecha } from '../../utils/fecha'
import { porcentaje } from '../../utils/graficas'
import { calcularNivel, destacados, nivelesGrafica } from '../../utils/nivel'
import {
  DIAS_AVISO,
  contarCeldas,
  contarPorNivel,
  diasParaVencer,
  evaluar,
  estadoVigencia,
  masPrioritarias,
  porGrupo,
  segmentosSeguimiento,
  segmentosVigencia,
  tomada,
  totalBeneficios,
} from '../../utils/resumenOportunidades'
import type { CatalogosOportunidades, Oportunidad } from '../../types/oportunidades'
import './InformacionOportunidades.css'

type Props = {
  onVolver: () => void
  // Modo lectura: lo publicado; editor: su borrador
  publicados: boolean
  // Procesos en el orden del menú (los creados desde el sitio al final): valor de la columna "proceso" y el nombre
  // de su botón como se ve (con el nombre cambiado en el Modo editor, si lo hay)
  procesos: { valor: string; etiqueta: string }[]
}

// "vence en 12 días", "venció hace 3 días", "vence hoy"
function textoVigencia(vigencia: string | null, hoy: Date) {
  const dias = diasParaVencer(vigencia, hoy)
  if (dias === null) return 'NA'
  if (dias === 0) return `${formatoFecha(vigencia)} · vence hoy`
  if (dias < 0) return `${formatoFecha(vigencia)} · venció hace ${-dias} ${dias === -1 ? 'día' : 'días'}`
  return `${formatoFecha(vigencia)} · en ${dias} ${dias === 1 ? 'día' : 'días'}`
}

// Panorama de la Evaluación de Oportunidades: qué tan conveniente es abordarlas, de dónde surgen,
// cuántas ya se tomaron (folio) y cuáles están por vencer
function InformacionOportunidades({ onVolver, publicados, procesos: listaProcesos }: Props) {
  const nombreProceso = (p: string) => listaProcesos.find((x) => x.valor === p)?.etiqueta ?? p
  const [ops, setOps] = useState<Oportunidad[] | null>(null)
  const [cat, setCat] = useState<CatalogosOportunidades | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Filtro por proceso (los mismos de la Matriz de Riesgos y de los dashboards de oportunidades)
  const [proceso, setProceso] = useState('')
  const [hoy] = useState(() => new Date())

  useEffect(() => {
    let vigente = true
    Promise.all([listarTodasOportunidades(publicados), cargarCatalogosOportunidades()])
      .then(([o, c]) => {
        if (!vigente) return
        setOps(o)
        setCat(c)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [publicados])

  const todos = proceso === ''

  const resumen = useMemo(() => {
    if (!ops || !cat) return null
    const evaluadas = evaluar(ops, cat.matriz, cat.evaluacion)
    const vistas = todos ? evaluadas : evaluadas.filter((e) => e.oportunidad.proceso === proceso)
    const lista = nivelesGrafica(cat.evaluacion)
    const niveles = contarPorNivel(vistas, lista)
    const vigencias = segmentosVigencia(vistas, hoy)
    const conteoVigencia = (clave: string) => vigencias.find((v) => v.clave === clave)?.valor ?? 0
    const tomadas = vistas.filter((e) => tomada(e.oportunidad)).length
    return {
      total: vistas.length,
      beneficios: totalBeneficios(vistas),
      lista,
      niveles,
      paraAbordar: destacados(lista, niveles),
      tomadas,
      porVencer: conteoVigencia('porvencer'),
      vencidas: conteoVigencia('vencida'),
      celdas: contarCeldas(vistas),
      porProceso: porGrupo(evaluadas, listaProcesos.map((p) => p.valor), (o) => o.proceso, lista).map((g) => ({
        ...g,
        etiqueta: listaProcesos.find((p) => p.valor === g.clave)?.etiqueta ?? g.clave,
      })),
      conOportunidades: listaProcesos.filter((p) => evaluadas.some((e) => e.oportunidad.proceso === p.valor)).length,
      porEnfoque: porGrupo(vistas, cat.enfoques, (o) => o.enfoque, lista),
      porOrigen: porGrupo(vistas, cat.origenes, (o) => o.origen, lista),
      seguimiento: segmentosSeguimiento(vistas),
      vigencias,
      prioritarias: masPrioritarias(vistas, 8),
    }
  }, [ops, cat, proceso, todos, hoy, listaProcesos])

  return (
    <PanelVisual
      matriz="Evaluación de Oportunidades"
      onVolver={onVolver}
      publicados={publicados}
      filtro={{
        etiqueta: 'Proceso',
        todos: 'Todos los procesos',
        valor: proceso,
        opciones: listaProcesos,
        onChange: setProceso,
      }}
      error={error}
      cargando={!resumen}
      vacio={
        resumen?.total === 0
          ? todos
            ? 'Todavía no hay oportunidades registradas.'
            : `${nombreProceso(proceso)} todavía no tiene oportunidades registradas.`
          : null
      }
    >
      {resumen && cat && (
        <>
          <section className="panel-visual-indicadores" aria-label="Indicadores">
            <TarjetaIndicador
              etiqueta="Oportunidades registradas"
              valor={resumen.total}
              detalle={
                todos
                  ? `en ${resumen.conOportunidades} de ${listaProcesos.length} procesos · ${resumen.beneficios} beneficios esperados`
                  : `${nombreProceso(proceso)} · ${resumen.beneficios} beneficios esperados`
              }
            />
            <TarjetaIndicador
              etiqueta={CRITERIOS.oportunidades.indicador}
              valor={resumen.paraAbordar.total}
              detalle={`${resumen.paraAbordar.nombres} · ${porcentaje(resumen.paraAbordar.total, resumen.total)}%`}
              color={resumen.paraAbordar.color}
            />
            <TarjetaIndicador
              etiqueta="Tomadas"
              valor={resumen.tomadas}
              detalle={`con folio asignado · ${porcentaje(resumen.tomadas, resumen.total)}%`}
              color="--estado-bien"
            />
            <TarjetaIndicador
              etiqueta="Vigencia por atender"
              valor={resumen.porVencer + resumen.vencidas}
              detalle={`${resumen.porVencer} por vencer (${DIAS_AVISO} días) · ${resumen.vencidas} vencidas`}
              color="--estado-proceso"
            />
          </section>

          <div className="panel-visual-par">
            <TarjetaGrafica
              titulo="Matriz impacto × tiempo"
              descripcion="Arriba a la derecha: mayor beneficio en menos tiempo"
            >
              <MapaCalor
                ejeY={{ titulo: 'Impacto', escala: cat.impacto }}
                ejeX={{ titulo: 'Tiempo', escala: cat.tiempo }}
                nivel={(i, t) => calcularNivel(cat.matriz, cat.evaluacion, i, t)}
                conteo={(i, t) => resumen.celdas.get(`${i}-${t}`) ?? 0}
                singular="oportunidad"
                plural="oportunidades"
              />
            </TarjetaGrafica>
            <TarjetaGrafica titulo="Nivel de viabilidad" descripcion="Qué tan conveniente es abordar cada oportunidad">
              <BarrasNivel niveles={resumen.lista} conteo={resumen.niveles} total={resumen.total} />
            </TarjetaGrafica>
          </div>

          {todos && (
            <TarjetaGrafica
              titulo="Viabilidad por proceso"
              descripcion="Clic en un proceso para ver solo sus datos"
              extra={<Leyenda elementos={resumen.lista} />}
            >
              <NivelesPorGrupo
                niveles={resumen.lista}
                filas={resumen.porProceso}
                onElegir={setProceso}
                textoVacio="—"
              />
            </TarjetaGrafica>
          )}

          <div className="panel-visual-par">
            <TarjetaGrafica
              titulo="Viabilidad por enfoque"
              descripcion="Oportunidades por enfoque y su viabilidad"
              extra={todos ? undefined : <Leyenda elementos={resumen.lista} />}
            >
              <NivelesPorGrupo niveles={resumen.lista} filas={resumen.porEnfoque} textoVacio="—" />
            </TarjetaGrafica>
            <TarjetaGrafica titulo="¿De dónde surgen?" descripcion="Oportunidades por origen y su viabilidad">
              <NivelesPorGrupo niveles={resumen.lista} filas={resumen.porOrigen} textoVacio="—" />
            </TarjetaGrafica>
          </div>

          <div className="panel-visual-par panel-visual-par-ancho">
            <TarjetaGrafica titulo="Seguimiento" descripcion="Si ya se tomaron y cómo va su vigencia">
              <div className="panel-visual-bloques">
                <div>
                  <h3>Folio asignado</h3>
                  <BarraProporcion segmentos={resumen.seguimiento} total={resumen.total} />
                </div>
                <div>
                  <h3>Vigencia</h3>
                  <BarraProporcion segmentos={resumen.vigencias} total={resumen.total} />
                </div>
              </div>
            </TarjetaGrafica>
            <TarjetaGrafica
              titulo="Oportunidades por abordar"
              descripcion={`Las ${resumen.prioritarias.length} más convenientes según su clasificación`}
            >
              <TablaDestacados
                tituloNivel="Viabilidad"
                encabezados={
                  todos ? ['Oportunidad', 'Proceso', 'Folio', 'Vigencia'] : ['Oportunidad', 'Folio', 'Vigencia']
                }
                filas={resumen.prioritarias.map(({ oportunidad: o, nivel }) => ({
                  id: o.id,
                  nivel,
                  celdas: [
                    <span key="oportunidad">
                      {o.oportunidad}
                      {o.beneficios.length > 0 && (
                        <small className="informacion-oportunidades-beneficios">
                          {o.beneficios.length} {o.beneficios.length === 1 ? 'beneficio' : 'beneficios'}:{' '}
                          {o.beneficios.join(' · ')}
                        </small>
                      )}
                    </span>,
                    ...(todos ? [o.proceso] : []),
                    o.folio,
                    <span
                      key="vigencia"
                      className={`informacion-oportunidades-vigencia ${estadoVigencia(o.vigencia, hoy)}`}
                    >
                      {textoVigencia(o.vigencia, hoy)}
                    </span>,
                  ],
                }))}
              />
            </TarjetaGrafica>
          </div>
        </>
      )}
    </PanelVisual>
  )
}

export default InformacionOportunidades
