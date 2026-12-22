import FolioAcciones from '../components/FolioAcciones/FolioAcciones'
import ListaItems from '../components/ListaItems/ListaItems'
import NivelRiesgo from '../components/NivelRiesgo/NivelRiesgo'
import PendientesRiesgo from '../components/PendientesRiesgo/PendientesRiesgo'
import RecurrenciaRiesgo from '../components/RecurrenciaRiesgo/RecurrenciaRiesgo'
import SinValor from '../components/SinValor/SinValor'
import ValorAutomatico from '../components/ValorAutomatico/ValorAutomatico'
import { camposDe, verEscala } from './campos'
import { reglaProbabilidad } from './criterios'
import { cargarCatalogosRiesgos, tablaRiesgos } from '../services/riesgos'
import { aBorradorRiesgo, aDatosRiesgo, borradorRiesgoVacio, faltantesRiesgo } from '../utils/borradorRiesgo'
import { accionesCerradas } from '../utils/acciones'
import { formatoFecha } from '../utils/fecha'
import { aNumero } from '../utils/lista'
import { calcularNivel } from '../utils/nivel'
import type { Modulo } from '../types/registros'
import type { BorradorRiesgo, CatalogosRiesgos, Riesgo, RiesgoInput } from '../types/riesgos'

const EFECTIVIDADES = ['Efectivo', 'No Efectivo', 'En Proceso']

const campo = camposDe<BorradorRiesgo, CatalogosRiesgos>()

// Nombres de los campos en el historial de cambios (los mismos encabezados de la tabla)
const ETIQUETAS: Record<string, string> = {
  proceso: 'Proceso',
  fecha_incorporacion: 'Fecha de incorporación',
  tipo_riesgo: 'Tipo de riesgo',
  fuente_actividad: 'Fuente / Actividad',
  evento_riesgo: 'Evento / Riesgo',
  causa: 'Causa',
  consecuencia_impacto: 'Consecuencia / Impacto',
  controles: 'Control',
  severidad: 'Severidad',
  probabilidad: 'Probabilidad',
  folio: 'Folio (acciones)',
  efectividad: 'Efectividad en el Periodo',
  fecha_ocurrencia: 'Fecha de ocurrencia',
  acciones_cerradas: 'Acciones cerradas',
  // Comentarios de la primera versión (migración 20261222000000, ya pasados a "comentarios"): para su historial
  comentario_evento: 'Comentario de Evento / Riesgo',
  comentario_causa: 'Comentario de Causa',
  comentario_consecuencia: 'Comentario de Consecuencia / Impacto',
}

// P automática (migraciones 20261126000000, 20261127010000 y 20261202010000): con ocurrencias, el nivel más
// alto mientras las acciones estén abiertas; desde el cierre de acciones baja sola. Sin ocurrencias, la
// capturada a mano. Los meses de cada nivel se ajustan en "Criterios de evaluación" (probabilidad_riesgo.meses)
function explicacionP(cat: CatalogosRiesgos) {
  const maxima = cat.probabilidad.at(-1)?.numero ?? 5
  return (
    'Ocurrencias: "¿Se materializó?" del riesgo, aspectos ambientales relacionados como "ya se materializó" y sus materializaciones. ' +
    `Con acciones abiertas se queda en ${maxima}. Al cerrar las acciones (columna Folio) baja sola contando desde el cierre: ` +
    `${reglaProbabilidad(cat.probabilidad)}. ` +
    `Cuando baja de ${maxima}, la efectividad pasa sola a "Efectivo". ` +
    'Si se borran las ocurrencias, vuelve a la probabilidad capturada a mano.'
  )
}
const detalleP = (r: Pick<Riesgo, 'acciones_cerradas' | 'fecha_ocurrencia'>) =>
  accionesCerradas(r) && r.acciones_cerradas
    ? `Automática · acciones cerradas ${formatoFecha(r.acciones_cerradas)}`
    : `Automática · ocurrió ${formatoFecha(r.fecha_ocurrencia)} · acciones abiertas`

const nivel = (cat: CatalogosRiesgos, s: number | null, p: number | null) =>
  calcularNivel(cat.matriz, cat.evaluacion, s, p)

// Matriz de riesgos de un proceso: las filas nuevas ya traen ese proceso (fijo)
// y la columna Fuente / Actividad sugiere los valores de su propia tabla de actividades
export const crearModuloRiesgos = (
  proceso: string,
  tablaActividades: string | string[],
): Modulo<Riesgo, RiesgoInput, BorradorRiesgo, CatalogosRiesgos> => ({
  nombre: 'riesgo',
  textoVacio: 'No hay riesgos registrados. Usa el botón + para agregar uno.',
  ...tablaRiesgos(proceso),
  etiquetas: ETIQUETAS,
  cargarCatalogos: (publicados) => cargarCatalogosRiesgos(proceso, tablaActividades, publicados),
  vacio: () => ({ ...borradorRiesgoVacio(), proceso }),
  aBorrador: aBorradorRiesgo,
  aDatos: aDatosRiesgo,
  faltantes: faltantesRiesgo,
  confirmarBorrado: (r) => `¿Borrar el riesgo N. ${r.id} (${r.evento_riesgo})?`,
  // Lista de pendientes del editor ("Actualizar las Acciones y el Folio del Riesgo N. x")
  panel: (cat, ctx) => (ctx.editable ? <PendientesRiesgo pendientes={cat.pendientes} /> : null),
  // Fuente/Actividad, Causa y Consecuencia sugieren de sus catálogos con campo.sugerido (lista con flecha)
  sugerencias: () => [],
  grupos: [
    {
      titulo: 'Evento',
      columnas: [
        {
          titulo: 'N.',
          className: 'centro col-n',
          ver: (r) => r.id,
          editar: () => <SinValor />,
        },
        {
          titulo: 'Proceso',
          className: 'col-media',
          ver: (r) => r.proceso,
          editar: (b) => b.proceso,
        },
        {
          titulo: 'Fecha de incorporación',
          className: 'centro col-fecha',
          ver: (r) => formatoFecha(r.fecha_incorporacion),
          editar: campo.fecha('fecha_incorporacion', 'Fecha de incorporación'),
        },
        {
          titulo: 'Tipo de riesgo',
          className: 'col-corta',
          ver: (r) => r.tipo_riesgo,
          editar: campo.seleccion('tipo_riesgo', 'Tipo de riesgo', (cat) => cat.tiposRiesgo),
        },
      ],
    },
    {
      titulo: 'Identificación de riesgos',
      columnas: [
        {
          titulo: 'Fuente / Actividad',
          className: 'col-media',
          ver: (r) => r.fuente_actividad,
          // Texto libre con sugerencias del catálogo de actividades del proceso (escribir o flecha)
          editar: campo.sugerido('fuente_actividad', 'Fuente / Actividad', (cat) => cat.fuentes, 'Fuente / Actividad'),
        },
        {
          titulo: 'Evento / Riesgo',
          className: 'col-larga',
          ver: (r) => r.evento_riesgo,
          editar: campo.texto('evento_riesgo', 'Evento / Riesgo', { placeholder: '¿Qué pudiera pasar?' }),
        },
        {
          titulo: 'Causa',
          className: 'col-media',
          ver: (r) => r.causa,
          editar: campo.sugerido('causa', 'Causa', (cat) => cat.causas, 'Causa'),
        },
        {
          titulo: 'Consecuencia / Impacto',
          className: 'col-media',
          ver: (r) => r.consecuencia_impacto,
          editar: campo.sugerido(
            'consecuencia_impacto',
            'Consecuencia / Impacto',
            (cat) => cat.consecuencias,
            'Consecuencia / Impacto',
          ),
        },
        {
          titulo: 'Control',
          className: 'col-larga',
          ver: (r) => <ListaItems items={r.controles} />,
          editar: campo.texto('controles', 'Control', { placeholder: 'Mecanismos vigentes' }),
        },
      ],
    },
    {
      titulo: 'Análisis de riesgo',
      columnas: [
        {
          titulo: 'S',
          className: 'centro col-escala',
          ver: (r, cat) => verEscala(cat.severidad, r.severidad),
          editar: campo.escala('severidad', 'Severidad', (cat) => cat.severidad),
        },
        {
          titulo: 'P',
          className: 'centro col-escala',
          // Con fecha de ocurrencia la calcula la base de datos (baja sola con el tiempo);
          // sin fecha se elige a mano
          ver: (r, cat) =>
            r.fecha_ocurrencia ? (
              <ValorAutomatico detalle={detalleP(r)} explicacion={explicacionP(cat)}>
                {verEscala(cat.probabilidad, r.probabilidad)}
              </ValorAutomatico>
            ) : (
              verEscala(cat.probabilidad, r.probabilidad)
            ),
          editar: (b, cambiar, cat) =>
            b.fecha_ocurrencia ? (
              <ValorAutomatico
                detalle={detalleP({
                  fecha_ocurrencia: b.fecha_ocurrencia,
                  acciones_cerradas: b.acciones_cerradas || null,
                })}
                explicacion={explicacionP(cat)}
              >
                {verEscala(cat.probabilidad, Number(b.probabilidad))}
              </ValorAutomatico>
            ) : (
              campo.escala('probabilidad', 'Probabilidad', (c) => c.probabilidad)(b, cambiar, cat)
            ),
        },
      ],
    },
    {
      titulo: 'Valoración de riesgo',
      columnas: [
        {
          titulo: 'Nivel de riesgo',
          className: 'col-nivel',
          ver: (r, cat) => <NivelRiesgo nivel={nivel(cat, r.severidad, r.probabilidad)} />,
          editar: (b, _cambiar, cat) => (
            <NivelRiesgo nivel={nivel(cat, aNumero(b.severidad), aNumero(b.probabilidad))} />
          ),
        },
      ],
    },
    {
      titulo: 'Tratamiento de Riesgo',
      columnas: [
        {
          titulo: 'Folio (acciones)',
          className: 'centro col-corta',
          // Folio, estado de sus acciones y "¿Cerrar acciones?" (desde el cierre baja la probabilidad)
          ver: (r, _cat, ctx) => <FolioAcciones riesgo={r} editable={ctx.editable} onCambio={ctx.recargar} />,
          editar: campo.texto('folio', 'Folio (acciones)'),
        },
        {
          titulo: 'Efectividad en el Periodo',
          className: 'centro col-corta',
          ver: (r) => r.efectividad ?? <SinValor />,
          editar: campo.seleccion('efectividad', 'Efectividad en el Periodo', () => EFECTIVIDADES),
        },
        {
          // Veces que se ha materializado: directas + aspectos ambientales relacionados (ver RecurrenciaRiesgo)
          titulo: 'Recurrencia',
          className: 'centro',
          ver: (r, cat, ctx) => (
            <RecurrenciaRiesgo
              riesgoId={r.id}
              folio={r.folio}
              ocurrencias={cat.ocurrencias.get(r.id) ?? []}
              editable={ctx.editable}
              onCambio={ctx.recargar}
            />
          ),
          editar: () => <SinValor />,
        },
      ],
    },
  ],
})
