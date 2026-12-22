import { useEffect, useMemo, useState } from 'react'
import BarraProporcion from '../BarraProporcion/BarraProporcion'
import BarrasNivel from '../BarrasNivel/BarrasNivel'
import Leyenda from '../Leyenda/Leyenda'
import MapaCalor from '../MapaCalor/MapaCalor'
import NivelesPorGrupo from '../NivelesPorGrupo/NivelesPorGrupo'
import PanelVisual from '../PanelVisual/PanelVisual'
import SinValor from '../SinValor/SinValor'
import TablaDestacados from '../TablaDestacados/TablaDestacados'
import TarjetaGrafica from '../TarjetaGrafica/TarjetaGrafica'
import TarjetaIndicador from '../TarjetaIndicador/TarjetaIndicador'
import { CRITERIOS } from '../../config/criterios'
import { cargarDatosVisuales, leerOcurrencias, listarTodosRiesgos } from '../../services/riesgos'
import { porcentaje, segmentosEfectividad } from '../../utils/graficas'
import { calcularNivel, destacados, nivelesGrafica } from '../../utils/nivel'
import { contarCeldas, contarPorNivel, evaluar, masRecurrentes, porProceso } from '../../utils/resumenRiesgos'
import type { OcurrenciaRiesgo, Riesgo } from '../../types/riesgos'

type Props = {
  onVolver: () => void
  // Modo lectura: lo publicado; editor: su borrador
  publicados: boolean
  // Procesos en el orden del menú (los creados desde el sitio al final): valor de la columna "proceso" y el nombre
  // de su botón como se ve (con el nombre cambiado en el Modo editor, si lo hay)
  procesos: { valor: string; etiqueta: string }[]
}

type Datos = Awaited<ReturnType<typeof cargarDatosVisuales>>

// Panorama de la matriz de riesgos de todos los procesos (o de uno, con el filtro)
function InformacionRiesgos({ onVolver, publicados, procesos: listaProcesos }: Props) {
  const nombreProceso = (p: string) => listaProcesos.find((x) => x.valor === p)?.etiqueta ?? p
  const [riesgos, setRiesgos] = useState<Riesgo[] | null>(null)
  const [datos, setDatos] = useState<Datos | null>(null)
  // Ocurrencias por riesgo (recurrencia), para "Riesgos prioritarios"
  const [ocurrencias, setOcurrencias] = useState<Map<number, OcurrenciaRiesgo[]> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [proceso, setProceso] = useState('')

  useEffect(() => {
    let vigente = true
    Promise.all([listarTodosRiesgos(publicados), cargarDatosVisuales(), leerOcurrencias(publicados)])
      .then(([r, d, o]) => {
        if (!vigente) return
        setRiesgos(r)
        setDatos(d)
        setOcurrencias(o)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [publicados])

  const todos = proceso === ''

  const resumen = useMemo(() => {
    if (!riesgos || !datos || !ocurrencias) return null
    const evaluados = evaluar(riesgos, datos.matriz, datos.evaluacion)
    const vistos = todos ? evaluados : evaluados.filter((e) => e.riesgo.proceso === proceso)
    const lista = nivelesGrafica(datos.evaluacion)
    const niveles = contarPorNivel(vistos, lista)
    const efectividad = segmentosEfectividad(vistos.map((e) => e.riesgo.efectividad))
    const procesos = porProceso(evaluados, listaProcesos, lista)
    return {
      total: vistos.length,
      lista,
      niveles,
      atencion: destacados(lista, niveles),
      efectividad,
      efectivos: efectividad[0].valor,
      sinEvaluar: efectividad[3].valor,
      celdas: contarCeldas(vistos),
      procesos,
      conRiesgos: procesos.filter((p) => p.total > 0).length,
      prioritarios: masRecurrentes(vistos, (id) => ocurrencias?.get(id)?.length ?? 0, 8),
    }
  }, [riesgos, datos, ocurrencias, proceso, todos, listaProcesos])

  return (
    <PanelVisual
      matriz="Matriz de Riesgos"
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
            ? 'Todavía no hay riesgos registrados.'
            : `${nombreProceso(proceso)} todavía no tiene riesgos registrados.`
          : null
      }
    >
      {resumen && datos && (
        <>
          <section className="panel-visual-indicadores" aria-label="Indicadores">
            <TarjetaIndicador
              etiqueta="Riesgos registrados"
              valor={resumen.total}
              detalle={todos ? `en ${resumen.conRiesgos} de ${listaProcesos.length} procesos` : nombreProceso(proceso)}
            />
            <TarjetaIndicador
              etiqueta={CRITERIOS.riesgos.indicador}
              valor={resumen.atencion.total}
              detalle={`${resumen.atencion.nombres} · ${porcentaje(resumen.atencion.total, resumen.total)}% del total`}
              color={resumen.atencion.color}
            />
            <TarjetaIndicador
              etiqueta="Controles efectivos"
              valor={`${porcentaje(resumen.efectivos, resumen.total)}%`}
              detalle={`${resumen.efectivos} de ${resumen.total} riesgos`}
              color="--estado-bien"
            />
            <TarjetaIndicador
              etiqueta="Sin evaluar"
              valor={resumen.sinEvaluar}
              detalle="sin efectividad registrada"
              color="--estado-neutro"
            />
          </section>

          <div className="panel-visual-par">
            <TarjetaGrafica
              titulo="Mapa de calor"
              descripcion="Dónde se concentran los riesgos según su severidad y probabilidad"
            >
              <MapaCalor
                ejeY={{ titulo: 'Severidad', escala: datos.severidad }}
                ejeX={{ titulo: 'Probabilidad', escala: datos.probabilidad }}
                nivel={(s, p) => calcularNivel(datos.matriz, datos.evaluacion, s, p)}
                conteo={(s, p) => resumen.celdas.get(`${s}-${p}`) ?? 0}
                singular="riesgo"
                plural="riesgos"
              />
            </TarjetaGrafica>
            <TarjetaGrafica titulo="Distribución por nivel" descripcion="Cuántos riesgos hay en cada nivel">
              <BarrasNivel niveles={resumen.lista} conteo={resumen.niveles} total={resumen.total} />
            </TarjetaGrafica>
          </div>

          {todos && (
            <TarjetaGrafica
              titulo="Riesgos por proceso"
              descripcion="Clic en un proceso para ver solo sus datos"
              extra={<Leyenda elementos={resumen.lista} />}
            >
              <NivelesPorGrupo
                niveles={resumen.lista}
                filas={resumen.procesos}
                onElegir={setProceso}
                textoVacio="Sin riesgos"
              />
            </TarjetaGrafica>
          )}

          <div className="panel-visual-par panel-visual-par-ancho">
            <TarjetaGrafica titulo="Efectividad de controles" descripcion="Estado del control de cada riesgo">
              <BarraProporcion segmentos={resumen.efectividad} total={resumen.total} />
            </TarjetaGrafica>
            <TarjetaGrafica titulo="Riesgos prioritarios" descripcion="Los 8 más recurrentes">
              {/* Solo los que se han materializado; la tabla se va llenando conforme haya recurrencias */}
              {resumen.prioritarios.length > 0 ? (
                <TablaDestacados
                  tituloNivel="Nivel"
                  encabezados={
                    todos
                      ? ['Evento / Riesgo', 'Proceso', 'Recurrencia', 'Efectividad']
                      : ['Evento / Riesgo', 'Recurrencia', 'Efectividad']
                  }
                  filas={resumen.prioritarios.map(({ riesgo, nivel, recurrencia }) => ({
                    id: riesgo.id,
                    nivel,
                    celdas: [
                      riesgo.evento_riesgo,
                      ...(todos ? [riesgo.proceso] : []),
                      <b key="recurrencia">{recurrencia}</b>,
                      riesgo.efectividad ?? <SinValor key="efectividad" />,
                    ],
                  }))}
                />
              ) : (
                <p className="panel-visual-vacio">Todavía no hay riesgos materializados.</p>
              )}
            </TarjetaGrafica>
          </div>
        </>
      )}
    </PanelVisual>
  )
}

export default InformacionRiesgos
