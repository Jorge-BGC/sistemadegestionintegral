import ActividadAspecto from '../components/ActividadAspecto/ActividadAspecto'
import CampoActividad from '../components/CampoActividad/CampoActividad'
import CampoBuscable from '../components/CampoBuscable/CampoBuscable'
import CampoOpciones from '../components/CampoOpciones/CampoOpciones'
import MaterializacionAspecto from '../components/MaterializacionAspecto/MaterializacionAspecto'
import ListaItems from '../components/ListaItems/ListaItems'
import NivelRiesgo from '../components/NivelRiesgo/NivelRiesgo'
import SinValor from '../components/SinValor/SinValor'
import ValorAutomatico from '../components/ValorAutomatico/ValorAutomatico'
import { camposDe, verEscala } from './campos'
import { reglaFrecuencia, textoMeses } from './criterios'
import { cargarCatalogosAspectos, tablaAspectos } from '../services/aspectos'
import type { AreaAspectos } from '../services/aspectos'
import { aBorradorAspecto, aDatosAspecto, borradorAspectoVacio, faltantesAspecto } from '../utils/borradorAspecto'
import { aNumero } from '../utils/lista'
import { calcularNivel } from '../utils/nivel'
import type { Columna, Modulo, OpcionConTipo } from '../types/registros'
import type { AspectoAmbiental, AspectoAmbientalInput, BorradorAspecto, CatalogosAspectos } from '../types/aspectos'

const ESTADOS = ['Normal', 'Anormal', 'Emergencia']
const REAL_POTENCIAL = ['Real', 'Potencial']
const EFECTIVIDADES = ['Efectivo', 'No Efectivo', 'En Proceso']

const campo = camposDe<BorradorAspecto, CatalogosAspectos>()

// Nombres de los campos en el historial de cambios (los mismos encabezados de la tabla)
const ETIQUETAS: Record<string, string> = {
  area: 'Área',
  proceso: 'Proceso',
  actividad_principal: 'Actividad',
  actividad_sub: 'Subactividad',
  estado_proceso: 'Estado del proceso (normal, anormal, emergencia)',
  aspecto: 'Aspecto ambiental (causa)',
  real_potencial: '¿El aspecto es real o potencial?',
  impacto: 'Impacto ambiental (consecuencia)',
  tipo_impacto: 'Tipo de impacto (benéfico/adverso)',
  frecuencia: 'Frecuencia',
  frecuencia_manual: 'Frecuencia (capturada)',
  severidad: 'Severidad',
  controles: 'Controles operacionales (actuales) y otras medidas aplicadas',
  folio: 'Folio',
  efectividad: 'Efectividad',
  riesgo_id: 'Riesgo relacionado',
  tipo_relacion: 'Tipo de relación con el riesgo',
  fecha_relacion: 'Fecha de relación',
}

// Significancia: cruce F×S en matriz_aia y su rango en evaluacion_aia
const significancia = (cat: CatalogosAspectos, f: number | null, s: number | null) => (
  <NivelRiesgo nivel={calcularNivel(cat.matriz, cat.evaluacion, f, s)} />
)

const opcional = (v: string | null) => v ?? <SinValor />

// Aspectos e impactos se muestran agrupados: primero los adversos, luego los benéficos
const GRUPOS: Record<string, string> = { Adverso: 'Adversos', Benéfico: 'Benéficos' }
const agrupar = (os: OpcionConTipo[]) =>
  os
    .map((o) => ({ valor: o.nombre, etiqueta: o.nombre, grupo: GRUPOS[o.tipo ?? ''] ?? 'Sin clasificar' }))
    .sort((a, b) => Object.values(GRUPOS).indexOf(a.grupo) - Object.values(GRUPOS).indexOf(b.grupo))

const tipoDe = (os: OpcionConTipo[], nombre: string) => os.find((o) => o.nombre === nombre)?.tipo ?? ''

// F automática: la calcula la base de datos con las materializaciones (migración 20261125020000); el periodo
// (parametros_formulas) y el tope de cada nivel (frecuencia_aia.hasta) se ajustan en "Criterios de evaluación"

function verFrecuencia(id: number, frecuencia: number, cat: CatalogosAspectos) {
  const lista = cat.materializaciones.get(id)
  if (!lista?.length) return verEscala(cat.frecuencia, frecuencia)
  const { frec_meses } = cat.parametros
  const inicio = new Date()
  inicio.setMonth(inicio.getMonth() - frec_meses)
  const desde = inicio.toISOString().slice(0, 10)
  const recientes = lista.filter((m) => m.fecha > desde).length
  return (
    <ValorAutomatico
      detalle={`Automática · ${recientes} en ${textoMeses(frec_meses)}`}
      explicacion={reglaFrecuencia(cat.frecuencia, frec_meses)}
    >
      {verEscala(cat.frecuencia, frecuencia)}
    </ValorAutomatico>
  )
}

// Proceso con que nace una fila nueva: el fijo, o la primera opción del interruptor
const procesoInicial = ({ procesos }: AreaAspectos) =>
  'fijo' in procesos ? procesos.fijo : 'opciones' in procesos ? (procesos.opciones[0] ?? '') : ''

function editarProceso({
  procesos,
}: AreaAspectos): Columna<AspectoAmbiental, BorradorAspecto, CatalogosAspectos>['editar'] {
  if ('fijo' in procesos) return (b) => b.proceso
  if ('opciones' in procesos) {
    return (b, cambiar) => (
      <CampoOpciones
        valor={b.proceso}
        opciones={procesos.opciones}
        onChange={(v) => cambiar('proceso', v)}
        etiqueta="Proceso"
      />
    )
  }
  return campo.seleccion('proceso', 'Proceso', (cat) => cat.procesos)
}

// Matriz de aspectos de un área: sus procesos, su catálogo de actividades y los riesgos
// de su matriz de riesgos que se pueden relacionar
export const crearModuloAspectos = (
  area: AreaAspectos,
): Modulo<AspectoAmbiental, AspectoAmbientalInput, BorradorAspecto, CatalogosAspectos> => ({
  nombre: 'aspecto',
  textoVacio: 'No hay aspectos ambientales registrados. Usa el botón + para agregar uno.',
  ...tablaAspectos(area),
  etiquetas: ETIQUETAS,
  cargarCatalogos: (publicados) => cargarCatalogosAspectos(area, publicados),
  vacio: () => ({
    ...borradorAspectoVacio(),
    proceso: procesoInicial(area),
  }),
  aBorrador: aBorradorAspecto,
  aDatos: aDatosAspecto,
  faltantes: faltantesAspecto,
  confirmarBorrado: (a) => `¿Borrar el aspecto N. ${a.id} (${a.aspecto})?`,
  sugerencias: () => [],
  grupos: [
    {
      titulo: 'Identificación',
      columnas: [
        {
          titulo: 'N.',
          className: 'centro col-n',
          // Número + "¿Se materializó?" y el registro de materializaciones (alimenta la F automática)
          ver: (a, cat, ctx) => (
            <MaterializacionAspecto
              aspectoId={a.id}
              riesgoId={a.riesgo_id}
              materializaciones={cat.materializaciones.get(a.id) ?? []}
              editable={ctx.editable}
              onCambio={ctx.recargar}
            />
          ),
          editar: () => <SinValor />,
        },
        {
          titulo: 'Proceso',
          className: 'col-media',
          ver: (a) => a.proceso,
          // Fijo: solo se muestra · opciones: interruptor · tabla: lista desplegable
          editar: editarProceso(area),
        },
        {
          titulo: 'Actividad/Evento',
          className: 'col-larga',
          ver: (a, cat) => (
            <ActividadAspecto
              principal={a.actividad_principal}
              sub={a.actividad_sub}
              riesgoId={a.riesgo_id}
              tipoRelacion={a.tipo_relacion}
              fechaRelacion={a.fecha_relacion}
              materializado={cat.materializaciones.has(a.id)}
              riesgos={cat.riesgos}
            />
          ),
          // Sin texto libre: se elige en el modal (principal → sub → riesgo opcional)
          editar: (b, cambiar, cat) => (
            <CampoActividad
              valor={{
                principal: b.actividad_principal,
                sub: b.actividad_sub,
                riesgoId: b.riesgo_id,
                tipoRelacion: b.tipo_relacion,
              }}
              materializado={b.id !== '' && cat.materializaciones.has(Number(b.id))}
              actividades={cat.actividades}
              riesgos={cat.riesgos}
              areaRiesgos={area.procesoRiesgos}
              onChange={(e) => {
                cambiar('actividad_principal', e.principal)
                cambiar('actividad_sub', e.sub)
                cambiar('riesgo_id', e.riesgoId)
                cambiar('tipo_relacion', e.tipoRelacion)
              }}
            />
          ),
        },
        {
          titulo: 'Estado del proceso (normal, anormal, emergencia)',
          className: 'centro col-corta',
          ver: (a) => opcional(a.estado_proceso),
          editar: campo.seleccion('estado_proceso', 'Estado del proceso', () => ESTADOS),
        },
        {
          titulo: 'Aspecto ambiental (causa)',
          className: 'col-media',
          ver: (a) => a.aspecto,
          // Se escribe para buscar (autocompletado) o se elige de la lista. El aspecto define el tipo
          // de impacto; si el impacto elegido ya no coincide, se limpia
          editar: (b, cambiar, cat) => (
            <CampoBuscable
              valor={b.aspecto}
              opciones={agrupar(cat.aspectos)}
              etiqueta="Aspecto ambiental (causa)"
              onChange={(v) => {
                const tipo = tipoDe(cat.aspectos, v)
                cambiar('aspecto', v)
                cambiar('tipo_impacto', tipo)
                if (b.impacto && tipoDe(cat.impactos, b.impacto) !== tipo) cambiar('impacto', '')
              }}
            />
          ),
        },
        {
          titulo: '¿El aspecto es real o potencial?',
          className: 'centro col-corta',
          ver: (a) => opcional(a.real_potencial),
          editar: campo.seleccion('real_potencial', '¿El aspecto es real o potencial?', () => REAL_POTENCIAL),
        },
        {
          titulo: 'Impacto ambiental (consecuencia)',
          className: 'col-media',
          ver: (a) => a.impacto,
          // Solo los impactos del mismo tipo que el aspecto; se escribe para buscar o se elige de la lista
          editar: (b, cambiar, cat) => (
            <CampoBuscable
              valor={b.impacto}
              opciones={agrupar(cat.impactos.filter((i) => i.tipo === b.tipo_impacto))}
              etiqueta="Impacto ambiental (consecuencia)"
              deshabilitado={!b.tipo_impacto}
              vacio={b.tipo_impacto ? undefined : 'Elige primero el aspecto'}
              onChange={(v) => cambiar('impacto', v)}
            />
          ),
        },
        {
          titulo: 'Tipo de impacto (benéfico/adverso)',
          className: 'centro col-corta',
          ver: (a) => opcional(a.tipo_impacto),
          // Automático: lo decide el aspecto elegido
          editar: (b) =>
            b.tipo_impacto ? <span title="Según el aspecto elegido">{b.tipo_impacto}</span> : <SinValor />,
        },
      ],
    },
    {
      titulo: 'Análisis',
      columnas: [
        {
          titulo: 'F',
          className: 'centro col-escala',
          // Con materializaciones la calcula la base de datos; sin ellas se captura a mano
          ver: (a, cat) => verFrecuencia(a.id, a.frecuencia, cat),
          editar: (b, cambiar, cat) =>
            b.id && cat.materializaciones.has(Number(b.id))
              ? verFrecuencia(Number(b.id), Number(b.frecuencia), cat)
              : campo.escala('frecuencia', 'Frecuencia de ocurrencia', (c) => c.frecuencia)(b, cambiar, cat),
        },
        {
          titulo: 'S',
          className: 'centro col-escala',
          ver: (a, cat) => verEscala(cat.severidad, a.severidad),
          editar: campo.escala('severidad', 'Severidad', (cat) => cat.severidad),
        },
        {
          titulo: 'Significancia',
          className: 'col-nivel',
          ver: (a, cat) => significancia(cat, a.frecuencia, a.severidad),
          editar: (b, _cambiar, cat) => significancia(cat, aNumero(b.frecuencia), aNumero(b.severidad)),
        },
      ],
    },
    {
      titulo: 'Tratamiento',
      columnas: [
        {
          titulo: 'Controles operacionales (actuales) y otras medidas aplicadas',
          className: 'col-larga',
          ver: (a) => <ListaItems items={a.controles} />,
          editar: campo.texto('controles', 'Controles operacionales', {
            placeholder: 'Separa los controles con comas',
          }),
        },
        {
          titulo: 'Folio',
          className: 'centro col-corta',
          ver: (a) => a.folio,
          editar: campo.texto('folio', 'Folio'),
        },
        {
          titulo: 'Efectividad',
          className: 'centro col-corta',
          ver: (a) => opcional(a.efectividad),
          editar: campo.seleccion('efectividad', 'Efectividad', () => EFECTIVIDADES),
        },
      ],
    },
  ],
})

// Manufactura de EPS: sus actividades y los riesgos de la matriz "Manufactura EPS"
const areaMeps: AreaAspectos = {
  clave: 'meps',
  procesos: { tabla: 'procesos_aia_meps' },
  actividades: 'actividad_aia_meps',
  procesoRiesgos: 'Manufactura EPS',
}

// Gestión de Capital Humano: sus actividades y los riesgos de la matriz "Capital Humano"
const areaGch: AreaAspectos = {
  clave: 'gch',
  procesos: { tabla: 'procesos_aia_gch' },
  actividades: 'actividad_aia_gch',
  procesoRiesgos: 'Capital Humano',
}

// Gestión de Calidad: proceso fijo, sus actividades y los riesgos de la matriz "Gestión de Calidad"
const areaGc: AreaAspectos = {
  clave: 'gc',
  procesos: { fijo: 'Gestión de Calidad' },
  actividades: 'actividad_aia_gc',
  procesoRiesgos: 'Gestión de Calidad',
}

// Entrega de Producto al Cliente: sus procesos, actividades y los riesgos de la matriz del mismo nombre
const areaEpc: AreaAspectos = {
  clave: 'epc',
  procesos: { tabla: 'procesos_aia_epc' },
  actividades: 'actividad_aia_epc',
  procesoRiesgos: 'Entrega de Producto al Cliente',
}

// Programación de la Cadena Productiva: proceso con interruptor (Altamira por defecto)
// y los riesgos de la matriz "Programación de la Cadena"
const areaPcp: AreaAspectos = {
  clave: 'pcp',
  procesos: {
    opciones: ['Programación de la Cadena Productiva (Altamira)', 'Programación de la Cadena Productiva (CDMX)'],
  },
  actividades: 'actividad_aia_pcp',
  procesoRiesgos: 'Programación de la Cadena',
}

// Comercialización de EPS: proceso fijo y los riesgos de la matriz "Comercialización EPS"
const areaCeps: AreaAspectos = {
  clave: 'ceps',
  procesos: { fijo: 'Comercialización de Poliestireno expandible (CDMX)' },
  actividades: 'actividad_aia_ceps',
  procesoRiesgos: 'Comercialización EPS',
}

// Administración Financiera: proceso con interruptor (Altamira por defecto)
// y los riesgos de la matriz "Administración Financiera"
const areaAf: AreaAspectos = {
  clave: 'af',
  procesos: { opciones: ['Administración Financiera (Altamira)', 'Administración Financiera (CDMX)'] },
  actividades: 'actividad_aia_af',
  procesoRiesgos: 'Administración Financiera',
}

// MASH: sus procesos, actividades y los riesgos de la matriz "MASH"
const areaMash: AreaAspectos = {
  clave: 'mash',
  procesos: { tabla: 'procesos_aia_mash' },
  actividades: 'actividad_aia_mash',
  procesoRiesgos: 'MASH',
}

// Desarrollo Tecnológico: sus procesos, actividades y los riesgos de la matriz del mismo nombre
const areaDt: AreaAspectos = {
  clave: 'dt',
  procesos: { tabla: 'procesos_aia_dt' },
  actividades: 'actividad_aia_dt',
  procesoRiesgos: 'Desarrollo Tecnológico',
}

// Admon Proyectos: proceso fijo y los riesgos de la matriz "Admon Proyectos"
const areaAp: AreaAspectos = {
  clave: 'ap',
  procesos: { fijo: 'Proyectos (Altamira)' },
  actividades: 'actividad_aia_ap',
  procesoRiesgos: 'Admon Proyectos',
}

// Cadena de Suministro: sus procesos, actividades y los riesgos de la matriz "Cadena Suministro"
// (así, sin "de", está en procesos_riesgos)
const areaCs: AreaAspectos = {
  clave: 'cs',
  procesos: { tabla: 'procesos_aia_cs' },
  actividades: 'actividad_aia_cs',
  procesoRiesgos: 'Cadena Suministro',
}

// Mantenimiento: proceso fijo y los riesgos de la matriz "Mantenimiento"
const areaM: AreaAspectos = {
  clave: 'm',
  procesos: { fijo: 'Mantenimiento' },
  actividades: 'actividad_aia_m',
  procesoRiesgos: 'Mantenimiento',
}

// TI: proceso con interruptor (Altamira por defecto) y los riesgos de la matriz "TI"
const areaTi: AreaAspectos = {
  clave: 'ti',
  procesos: { opciones: ['Tecnologías de la Información (Altamira)', 'Tecnologías de la Información (CDMX)'] },
  actividades: 'actividad_aia_ti',
  procesoRiesgos: 'TI',
}

// Sustentabilidad & ESG: proceso fijo y los riesgos de la matriz "Sustentabilidad & ESG"
const areaSesg: AreaAspectos = {
  clave: 'sesg',
  procesos: { fijo: 'Sustentabilidad & ESG (CDMX)' },
  actividades: 'actividad_aia_sesg',
  procesoRiesgos: 'Sustentabilidad & ESG',
}

// Generación de Valor a Clientes: proceso con interruptor (Altamira por defecto)
// y los riesgos de la matriz "Generación de Valor Clientes"
const areaGvc: AreaAspectos = {
  clave: 'gvc',
  procesos: {
    opciones: ['Generación de Valor a Clientes (Altamira)', 'Generación de Valor a Clientes (CDMX)'],
  },
  actividades: 'actividad_aia_gvc',
  procesoRiesgos: 'Generación de Valor Clientes',
}

// Servicios Generales: proceso con interruptor (Altamira por defecto); sin matriz de riesgos asociada,
// así que no ofrece "Relacionar riesgo".
const areaSg: AreaAspectos = {
  clave: 'sg',
  procesos: { opciones: ['Todos los procesos (Altamira)', 'Todos los procesos (CDMX)'] },
  actividades: 'actividad_aia_sg',
  procesoRiesgos: null,
}

// Botón del menú: su texto, la clave del área (columna "area"), el proceso de su matriz de riesgos
// (para relacionar sus aspectos desde la Evaluación de Oportunidades) y su módulo
export const matrizAspectos = (titulo: string, area: AreaAspectos) => ({
  titulo,
  area: area.clave,
  procesoRiesgos: area.procesoRiesgos,
  modulo: crearModuloAspectos(area),
})

// Botones del menú "Matriz de Aspectos e Impactos Ambientales": uno por área
const FIJAS = {
  aspectos_meps: matrizAspectos('Manufactura de EPS', areaMeps),
  aspectos_gch: matrizAspectos('Gestión de Capital Humano', areaGch),
  aspectos_gc: matrizAspectos('Gestión de Calidad', areaGc),
  aspectos_epc: matrizAspectos('Entrega de Producto al Cliente', areaEpc),
  aspectos_pcp: matrizAspectos('Programación de la Cadena Productiva', areaPcp),
  aspectos_ceps: matrizAspectos('Comercialización de EPS', areaCeps),
  aspectos_af: matrizAspectos('Administración Financiera', areaAf),
  aspectos_mash: matrizAspectos('MASH', areaMash),
  aspectos_dt: matrizAspectos('Desarrollo Tecnológico', areaDt),
  aspectos_ap: matrizAspectos('Admon Proyectos', areaAp),
  aspectos_cs: matrizAspectos('Cadena de Suministro', areaCs),
  aspectos_m: matrizAspectos('Mantenimiento', areaM),
  aspectos_ti: matrizAspectos('TI', areaTi),
  aspectos_sesg: matrizAspectos('Sustentabilidad & ESG', areaSesg),
  aspectos_gvc: matrizAspectos('Generación de Valor a Clientes', areaGvc),
  aspectos_sg: matrizAspectos('Servicios Generales', areaSg),
}

// Las áreas creadas desde el sitio (botones tipo "area") se agregan al cargar el sitio con vista 'aspectos_area_<id>'
// y área 'area_<id>' (config/procesosCreados.ts); creado las distingue de las fijas
export type MatrizAspectos = keyof typeof FIJAS | `aspectos_area_${number}`
export type DefMatrizAspectos = ReturnType<typeof matrizAspectos> & { creado?: boolean }
export const MATRICES_ASPECTOS: Record<MatrizAspectos, DefMatrizAspectos> = { ...FIJAS } as Record<MatrizAspectos, DefMatrizAspectos>

// Áreas en el orden del menú (para la Información Visual): clave de la columna "area" y su nombre
export const areasAspectos = () =>
  (Object.keys(MATRICES_ASPECTOS) as MatrizAspectos[]).map((vista) => ({
    vista,
    clave: MATRICES_ASPECTOS[vista].area,
    etiqueta: MATRICES_ASPECTOS[vista].titulo,
  }))
