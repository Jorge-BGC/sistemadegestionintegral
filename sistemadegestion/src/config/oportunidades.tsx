import CampoRelacion from '../components/CampoRelacion/CampoRelacion'
import InsigniaNivel from '../components/InsigniaNivel/InsigniaNivel'
import ListaItems from '../components/ListaItems/ListaItems'
import RelacionOportunidad from '../components/RelacionOportunidad/RelacionOportunidad'
import SinValor from '../components/SinValor/SinValor'
import ValorAutomatico from '../components/ValorAutomatico/ValorAutomatico'
import { camposDe, verEscala } from './campos'
import { cargarCatalogosOportunidadesProceso, tablaOportunidades } from '../services/oportunidades'
import {
  aBorradorOportunidad,
  aDatosOportunidad,
  borradorOportunidadVacio,
  faltantesOportunidad,
} from '../utils/borradorOportunidad'
import { formatoFecha, unAnioDespues } from '../utils/fecha'
import { aNumero } from '../utils/lista'
import { calcularNivel } from '../utils/nivel'
import type { Nivel, Modulo } from '../types/registros'
import type {
  BorradorOportunidad,
  CatalogosOportunidadesProceso,
  Oportunidad,
  OportunidadInput,
} from '../types/oportunidades'

const campo = camposDe<BorradorOportunidad, CatalogosOportunidadesProceso>()

// Nombres de los campos en el historial de cambios (los mismos encabezados de la tabla)
const ETIQUETAS: Record<string, string> = {
  enfoque: 'Enfoque',
  proceso: 'Proceso',
  fecha_incorporacion: 'Fecha de Incorporación',
  antecedentes: 'Antecedentes',
  origen: 'Origen',
  riesgo_id: 'Riesgo relacionado',
  aspecto_id: 'Aspecto relacionado',
  oportunidad: '¿Cuál es la Oportunidad?',
  beneficios: 'Impacto Positivo Esperado (beneficios)',
  impacto: 'Impacto',
  tiempo: 'Tiempo de Implementación',
  folio: 'Folio asignado (en caso que se tome la oportunidad)',
  vigencia: 'Vigencia de OP',
}

const nivel = (cat: CatalogosOportunidadesProceso, i: number | null, t: number | null) =>
  calcularNivel(cat.matriz, cat.evaluacion, i, t)

// Clasificación: el número de la matriz I×T, con el color de su rango
const clasificacion = (n: Nivel | null) => (n ? <InsigniaNivel nivel={n} /> : <SinValor />)

// Nivel de viabilidad: la descripción del rango donde cae la clasificación
const viabilidad = (n: Nivel | null) => (n ? n.descripcion : <SinValor />)

const EXPLICACION_VIGENCIA = 'Se calcula sola: un año después de la fecha de incorporación'

// Evaluación de oportunidades de un proceso (mismo nombre que en la matriz de riesgos): las filas nuevas
// ya traen ese proceso (fijo) y se pueden relacionar sus riesgos y los aspectos de su área
// (areaAspectos: clave de la matriz de aspectos; null si el proceso no tiene).
export const crearModuloOportunidades = (
  proceso: string,
  areaAspectos: string | null,
): Modulo<Oportunidad, OportunidadInput, BorradorOportunidad, CatalogosOportunidadesProceso> => ({
  nombre: 'oportunidad',
  textoVacio: 'No hay oportunidades registradas. Usa el botón + para agregar una.',
  ...tablaOportunidades(proceso),
  etiquetas: ETIQUETAS,
  cargarCatalogos: (publicados) => cargarCatalogosOportunidadesProceso(proceso, areaAspectos, publicados),
  vacio: () => ({ ...borradorOportunidadVacio(), proceso }),
  aBorrador: aBorradorOportunidad,
  aDatos: aDatosOportunidad,
  faltantes: faltantesOportunidad,
  confirmarBorrado: (o) => `¿Borrar la oportunidad N. ${o.id} (${o.oportunidad})?`,
  // Origen sugiere de su catálogo con campo.sugerido (lista con flecha)
  sugerencias: () => [],
  grupos: [
    {
      titulo: '',
      columnas: [
        {
          titulo: 'N.',
          className: 'centro col-n',
          ver: (o) => o.id,
          editar: () => <SinValor />,
        },
        {
          titulo: 'Proceso',
          className: 'col-media',
          ver: (o) => o.proceso,
          // Fijo: el del dashboard
          editar: (b) => b.proceso,
        },
        {
          titulo: 'Enfoque',
          className: 'col-corta',
          ver: (o) => o.enfoque,
          editar: campo.seleccion('enfoque', 'Enfoque', (cat) => cat.enfoques),
        },
        {
          titulo: 'Fecha de Incorporación',
          className: 'centro col-fecha',
          ver: (o) => formatoFecha(o.fecha_incorporacion),
          editar: campo.fecha('fecha_incorporacion', 'Fecha de Incorporación'),
        },
        {
          titulo: 'Antecedentes',
          className: 'col-larga',
          ver: (o) => o.antecedentes,
          editar: campo.texto('antecedentes', 'Antecedentes', { placeholder: 'Antecedentes' }),
        },
        {
          titulo: 'Origen',
          className: 'col-media',
          ver: (o) => o.origen,
          editar: campo.sugerido('origen', 'Origen', (cat) => cat.origenes, 'Origen'),
        },
        {
          titulo: 'Riesgo y/o Aspecto Relacionado',
          className: 'col-media',
          ver: (o, cat) => (
            <RelacionOportunidad
              riesgoId={o.riesgo_id}
              aspectoId={o.aspecto_id}
              riesgos={cat.riesgos}
              aspectos={cat.aspectos}
            />
          ),
          // Sin texto libre: se elige en el modal (riesgos y aspectos del mismo proceso)
          editar: (b, cambiar, cat) => (
            <CampoRelacion
              valor={{ riesgoId: b.riesgo_id, aspectoId: b.aspecto_id }}
              proceso={proceso}
              riesgos={cat.riesgos}
              aspectos={cat.aspectos}
              conAspectos={areaAspectos !== null}
              onChange={(r) => {
                cambiar('riesgo_id', r.riesgoId)
                cambiar('aspecto_id', r.aspectoId)
              }}
            />
          ),
        },
        {
          titulo: '¿Cuál es la Oportunidad?',
          className: 'col-larga',
          ver: (o) => o.oportunidad,
          editar: campo.texto('oportunidad', '¿Cuál es la Oportunidad?'),
        },
        {
          titulo: 'Impacto Positivo Esperado (beneficios)',
          className: 'col-larga',
          ver: (o) => <ListaItems items={o.beneficios} />,
          editar: campo.texto('beneficios', 'Impacto Positivo Esperado (beneficios)', {
            placeholder: 'Separa los beneficios con comas',
          }),
        },
        {
          titulo: 'I',
          className: 'centro col-escala',
          ver: (o, cat) => verEscala(cat.impacto, o.impacto),
          editar: campo.escala('impacto', 'Impacto', (cat) => cat.impacto),
        },
        {
          titulo: 'T',
          className: 'centro col-escala',
          ver: (o, cat) => verEscala(cat.tiempo, o.tiempo),
          editar: campo.escala('tiempo', 'Tiempo de Implementación', (cat) => cat.tiempo),
        },
        {
          titulo: 'Clasificación',
          className: 'centro',
          ver: (o, cat) => clasificacion(nivel(cat, o.impacto, o.tiempo)),
          editar: (b, _cambiar, cat) => clasificacion(nivel(cat, aNumero(b.impacto), aNumero(b.tiempo))),
        },
        {
          titulo: 'Nivel de viabilidad',
          className: 'col-nivel',
          ver: (o, cat) => viabilidad(nivel(cat, o.impacto, o.tiempo)),
          editar: (b, _cambiar, cat) => viabilidad(nivel(cat, aNumero(b.impacto), aNumero(b.tiempo))),
        },
        {
          titulo: 'Folio asignado (en caso que se tome la oportunidad)',
          className: 'centro col-corta',
          ver: (o) => o.folio,
          editar: campo.texto('folio', 'Folio asignado'),
        },
        {
          titulo: 'Vigencia de OP',
          className: 'centro col-fecha',
          ver: (o) => formatoFecha(o.vigencia),
          // Automática: un año después de la fecha de incorporación (la base de datos la guarda igual)
          editar: (b) =>
            b.fecha_incorporacion ? (
              <ValorAutomatico detalle="Automática · 1 año después" explicacion={EXPLICACION_VIGENCIA}>
                {formatoFecha(unAnioDespues(b.fecha_incorporacion))}
              </ValorAutomatico>
            ) : (
              <span title="Se calcula al elegir la fecha de incorporación">NA</span>
            ),
        },
      ],
    },
  ],
})
