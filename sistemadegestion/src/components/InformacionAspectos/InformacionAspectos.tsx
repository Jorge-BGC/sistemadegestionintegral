import { useEffect, useMemo, useState } from 'react'
import BarraProporcion from '../BarraProporcion/BarraProporcion'
import BarrasConteo from '../BarrasConteo/BarrasConteo'
import Leyenda from '../Leyenda/Leyenda'
import NivelesPorGrupo from '../NivelesPorGrupo/NivelesPorGrupo'
import PanelVisual from '../PanelVisual/PanelVisual'
import SinValor from '../SinValor/SinValor'
import TablaDestacados from '../TablaDestacados/TablaDestacados'
import TarjetaGrafica from '../TarjetaGrafica/TarjetaGrafica'
import TarjetaIndicador from '../TarjetaIndicador/TarjetaIndicador'
import { CRITERIOS } from '../../config/criterios'
import { cargarDatosVisualesAspectos, listarTodosAspectos } from '../../services/aspectos'
import type { AspectoConArea } from '../../services/aspectos'
import { porcentaje, segmentosEfectividad } from '../../utils/graficas'
import { destacados, nivelesGrafica } from '../../utils/nivel'
import {
  aspectosFrecuentes,
  contarPorNivel,
  evaluar,
  masSignificativos,
  porArea,
  segmentosEstado,
  segmentosTipo,
} from '../../utils/resumenAspectos'

type Props = {
  onVolver: () => void
  // Modo lectura: lo publicado; editor: su borrador
  publicados: boolean
  // Áreas en el orden del menú (las creadas desde el sitio al final): clave de la columna "area" y el nombre de su
  // botón como se ve
  areas: { clave: string; etiqueta: string }[]
}

type Datos = Awaited<ReturnType<typeof cargarDatosVisualesAspectos>>

// Panorama de la Matriz de Aspectos e Impactos Ambientales de todas las áreas (o de una, con el filtro)
function InformacionAspectos({ onVolver, publicados, areas: listaAreas }: Props) {
  const nombreArea = (clave: string) => listaAreas.find((a) => a.clave === clave)?.etiqueta ?? clave
  const [aspectos, setAspectos] = useState<AspectoConArea[] | null>(null)
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [area, setArea] = useState('')

  useEffect(() => {
    let vigente = true
    Promise.all([listarTodosAspectos(publicados), cargarDatosVisualesAspectos()])
      .then(([a, d]) => {
        if (!vigente) return
        setAspectos(a)
        setDatos(d)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [publicados])

  const todas = area === ''

  const resumen = useMemo(() => {
    if (!aspectos || !datos) return null
    const evaluados = evaluar(aspectos, datos.matriz, datos.evaluacion)
    const vistos = todas ? evaluados : evaluados.filter((e) => e.aspecto.area === area)
    // El valor F × S más alto es el más significativo
    const lista = nivelesGrafica(datos.evaluacion, true)
    const niveles = contarPorNivel(vistos, lista)
    const areas = porArea(evaluados, listaAreas, lista)
    const tipos = segmentosTipo(vistos)
    return {
      total: vistos.length,
      lista,
      niveles,
      significativos: destacados(lista, niveles),
      beneficos: tipos.find((t) => t.clave === 'Benéfico')?.valor ?? 0,
      adversos: tipos.find((t) => t.clave === 'Adverso')?.valor ?? 0,
      conRiesgo: vistos.filter((e) => e.aspecto.riesgo_id !== null).length,
      tipos,
      estados: segmentosEstado(vistos),
      efectividad: segmentosEfectividad(vistos.map((e) => e.aspecto.efectividad)),
      areas,
      conAspectos: areas.filter((a) => a.total > 0).length,
      frecuentes: aspectosFrecuentes(vistos, 6),
      destacados: masSignificativos(vistos, 8),
    }
  }, [aspectos, datos, area, todas, listaAreas])

  return (
    <PanelVisual
      matriz="Matriz de Aspectos e Impactos Ambientales"
      onVolver={onVolver}
      publicados={publicados}
      filtro={{
        etiqueta: 'Área',
        todos: 'Todas las áreas',
        valor: area,
        opciones: listaAreas.map((a) => ({ valor: a.clave, etiqueta: a.etiqueta })),
        onChange: setArea,
      }}
      error={error}
      cargando={!resumen}
      vacio={
        resumen?.total === 0
          ? todas
            ? 'Todavía no hay aspectos registrados.'
            : `${nombreArea(area)} todavía no tiene aspectos registrados.`
          : null
      }
    >
      {resumen && datos && (
        <>
          <section className="panel-visual-indicadores" aria-label="Indicadores">
            <TarjetaIndicador
              etiqueta="Aspectos registrados"
              valor={resumen.total}
              detalle={todas ? `en ${resumen.conAspectos} de ${listaAreas.length} áreas` : nombreArea(area)}
            />
            <TarjetaIndicador
              etiqueta={CRITERIOS.aspectos.indicador}
              valor={resumen.significativos.total}
              detalle={`${resumen.significativos.nombres} · ${porcentaje(resumen.significativos.total, resumen.total)}% del total`}
              color={resumen.significativos.color}
            />
            <TarjetaIndicador
              etiqueta="Impactos benéficos"
              valor={resumen.beneficos}
              detalle={`frente a ${resumen.adversos} adversos`}
              color="--estado-bien"
            />
            <TarjetaIndicador
              etiqueta="Relacionados con un riesgo"
              valor={resumen.conRiesgo}
              detalle={`${porcentaje(resumen.conRiesgo, resumen.total)}% de los aspectos`}
              color="--accent"
            />
          </section>

          {todas && (
            <TarjetaGrafica
              titulo="Aspectos por área"
              descripcion="Clic en un área para ver solo sus datos"
              extra={<Leyenda elementos={resumen.lista} />}
            >
              <NivelesPorGrupo
                niveles={resumen.lista}
                filas={resumen.areas}
                onElegir={setArea}
                textoVacio="Sin aspectos"
              />
            </TarjetaGrafica>
          )}

          <div className="panel-visual-par">
            <TarjetaGrafica titulo="Perfil de los aspectos" descripcion="Cómo se reparten los aspectos registrados">
              <div className="panel-visual-bloques">
                <div>
                  <h3>Tipo de impacto</h3>
                  <BarraProporcion segmentos={resumen.tipos} total={resumen.total} />
                </div>
                <div>
                  <h3>Estado del proceso</h3>
                  <BarraProporcion segmentos={resumen.estados} total={resumen.total} />
                </div>
                <div>
                  <h3>Efectividad de controles</h3>
                  <BarraProporcion segmentos={resumen.efectividad} total={resumen.total} />
                </div>
              </div>
            </TarjetaGrafica>
            <TarjetaGrafica titulo="Aspectos más frecuentes" descripcion="Los que más se repiten en la matriz">
              <BarrasConteo elementos={resumen.frecuentes} />
            </TarjetaGrafica>
          </div>

          <TarjetaGrafica
            titulo="Aspectos más significativos"
            descripcion={`Los ${resumen.destacados.length} de mayor significancia`}
          >
            <TablaDestacados
              tituloNivel="Significancia"
              encabezados={[
                'Aspecto ambiental',
                'Actividad / Evento',
                ...(todas ? ['Área'] : []),
                'Riesgo relacionado',
              ]}
              filas={resumen.destacados.map(({ aspecto, nivel }) => ({
                id: aspecto.id,
                nivel,
                celdas: [
                  aspecto.aspecto,
                  <span key="actividad">
                    <b>{aspecto.actividad_principal}</b>: {aspecto.actividad_sub}
                  </span>,
                  ...(todas ? [nombreArea(aspecto.area)] : []),
                  aspecto.riesgo_id !== null ? `N. ${aspecto.riesgo_id}` : <SinValor key="riesgo" />,
                ],
              }))}
            />
          </TarjetaGrafica>
        </>
      )}
    </PanelVisual>
  )
}

export default InformacionAspectos
