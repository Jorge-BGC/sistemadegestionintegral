import type { ReactNode } from 'react'
import CampoBuscable from '../components/CampoBuscable/CampoBuscable'
import CampoEscala from '../components/CampoEscala/CampoEscala'
import CampoEntrada from '../components/CampoEntrada/CampoEntrada'
import CampoFecha from '../components/CampoFecha/CampoFecha'
import CampoSelect from '../components/CampoSelect/CampoSelect'
import type { OpcionSelect } from '../components/CampoSelect/CampoSelect'
import NivelRiesgo from '../components/NivelRiesgo/NivelRiesgo'
import SinValor from '../components/SinValor/SinValor'
import { tablaRegistros } from '../services/registros'
import { supabase } from '../services/supabase'
import { tablaFisica } from '../services/tablas'
import { calcularFila } from '../utils/calculos'
import { CAMPO_COMENTARIOS, comentariosABorrador, comentariosADatos, conComentario } from '../utils/comentarios'
import type { Comentarios } from '../utils/comentarios'
import type { Conteos, ValorCalculado } from '../utils/calculos'
import { formatoFecha } from '../utils/fecha'
import type { CampoImportable, Columna, ContextoFila, Grupo, Modulo, Registro } from '../types/registros'
import { normalizar } from '../utils/textoCelda'
import type {
  ColumnaOriginal,
  ColumnaPersonalizada,
  MatrizEditable,
  RegistroLibre,
  TablaPersonalizada,
  TipoColumna,
} from '../types/tablas'

// Una tabla creada desde el sitio se muestra y se captura con el mismo panel que las matrices
// (PanelRegistros): aquí se arma su Modulo a partir de su definición (columnas, tipos, obligatorias,
// relaciones). Las columnas archivadas no se muestran.

type Borrador = Record<string, string>
type Datos = Record<string, string | number | boolean | Comentarios | null>
// relaciones: opciones de cada columna de relación (por su campo "c<id>"), los registros de la tabla a la que
// apunta. conteos: para cada calculada de conteo, cuántos registros de la otra tabla apuntan a cada uno.
type Catalogos = { relaciones: Record<string, OpcionSelect[]>; conteos: Conteos }

export const TIPOS_COLUMNA: { tipo: TipoColumna; nombre: string; ayuda: string }[] = [
  { tipo: 'texto', nombre: 'Texto', ayuda: 'Cualquier texto' },
  { tipo: 'numero', nombre: 'Número', ayuda: 'Cantidades, con decimales si hace falta' },
  { tipo: 'fecha', nombre: 'Fecha', ayuda: 'Se elige en un calendario' },
  { tipo: 'opciones', nombre: 'Lista de opciones', ayuda: 'Se elige una de las opciones que definas' },
  { tipo: 'si_no', nombre: 'Sí / No', ayuda: 'Una respuesta de sí o no' },
  { tipo: 'relacion', nombre: 'Relación con…', ayuda: 'Se elige un registro de otra tabla (o de una matriz)' },
  { tipo: 'calculada', nombre: 'Calculada', ayuda: 'Se calcula sola a partir de otras columnas (no se captura)' },
]

// Matrices con las que se puede relacionar una tabla, y cómo se nombra cada uno de sus registros
const MATRICES: Record<string, { nombre: string; columnas: string; etiqueta: (f: Record<string, unknown>) => string }> =
  {
    riesgos: {
      nombre: 'Matriz de Riesgos',
      columnas: 'id, proceso, evento_riesgo',
      etiqueta: (f) => `${f.evento_riesgo} (${f.proceso})`,
    },
    oportunidades: {
      nombre: 'Evaluación de Oportunidades',
      columnas: 'id, proceso, oportunidad',
      etiqueta: (f) => `${f.oportunidad} (${f.proceso})`,
    },
    aspectos_ambientales: {
      nombre: 'Matriz de Aspectos e Impactos Ambientales',
      columnas: 'id, proceso, aspecto',
      etiqueta: (f) => `${f.aspecto} (${f.proceso})`,
    },
  }

// Tablas con las que se puede relacionar una columna: las matrices y las tablas creadas
export const destinosRelacion = (tablas: TablaPersonalizada[]) => [
  ...Object.entries(MATRICES).map(([valor, m]) => ({ valor, etiqueta: m.nombre })),
  ...tablas.map((t) => ({ valor: tablaFisica(t.id), etiqueta: t.nombre })),
]

const SI = 'Sí'
const NO = 'No'
const campo = (c: ColumnaPersonalizada) => `c${c.id}`
const visibles = (t: TablaPersonalizada) => t.columnas.filter((c) => !c.archivada)

// "12,5" o "12.5" → 12.5; null si no es un número
function numero(t: string) {
  const limpio = t.trim().replace(/\s/g, '').replace(',', '.')
  if (limpio === '' || !/^-?\d+(\.\d+)?$/.test(limpio)) return null
  return Number(limpio)
}

// Registros de la tabla a la que apunta una relación, como opciones "N. 3 · Aceite usado"
async function registrosDe(destino: string, todas: TablaPersonalizada[], publicados: boolean): Promise<OpcionSelect[]> {
  const matriz = MATRICES[destino]
  const otra = todas.find((t) => tablaFisica(t.id) === destino)
  // Lo que identifica a un registro de una tabla creada: su primera columna visible
  const principal = otra ? visibles(otra)[0] : undefined
  const columnas = matriz ? matriz.columnas : ['id', ...(principal ? [campo(principal)] : [])].join(', ')
  const origen = publicados ? `${destino}_publicados` : destino
  const { data, error } = await supabase.from(origen).select(columnas).order('id')
  if (error) throw new Error(`Tabla relacionada: ${error.message}`)
  return (data as unknown as Record<string, unknown>[]).map((f) => {
    const texto = matriz ? matriz.etiqueta(f) : principal ? String(f[campo(principal)] ?? '') : ''
    return { valor: String(f.id), etiqueta: texto ? `N. ${f.id} · ${texto}` : `N. ${f.id}` }
  })
}

// Para cada calculada de conteo: cuántos registros de la otra tabla apuntan a cada registro de esta
async function conteosDe(columnas: ColumnaPersonalizada[], publicados: boolean): Promise<Conteos> {
  const conteos: Conteos = {}
  for (const c of columnas) {
    if (c.tipo !== 'calculada' || c.calculo?.tipo !== 'conteo') continue
    const { tabla, columna } = c.calculo
    const origen = publicados ? `${tabla}_publicados` : tabla
    const { data, error } = await supabase.from(origen).select(columna)
    if (error) throw new Error(`Conteo de «${c.nombre}»: ${error.message}`)
    const cuenta = new Map<number, number>()
    for (const f of data as unknown as Record<string, number | null>[]) {
      const id = f[columna]
      if (id !== null && id !== undefined) cuenta.set(id, (cuenta.get(id) ?? 0) + 1)
    }
    conteos[campo(c)] = cuenta
  }
  return conteos
}

// Relaciones y conteos de unas columnas (borrador para editores, publicados en lectura)
async function catalogosDe(columnas: ColumnaPersonalizada[], todas: TablaPersonalizada[], publicados: boolean) {
  const [relaciones, conteos] = await Promise.all([
    Promise.all(
      columnas
        .filter((c) => c.tipo === 'relacion' && c.relacion)
        .map(async (c) => [campo(c), await registrosDe(c.relacion!, todas, publicados)] as const),
    ),
    conteosDe(columnas, publicados),
  ])
  return { relaciones: Object.fromEntries(relaciones), conteos }
}

// Cómo se ve el valor de una calculada: número, fecha, texto o nivel (con su color)
function verCalculado(v: ValorCalculado): ReactNode {
  if (v === null || v === undefined || v === '') return <SinValor />
  if (typeof v === 'object') return <NivelRiesgo nivel={{ valor: v.valor, descripcion: v.nombre, color: v.color }} />
  if (typeof v === 'number') return v.toLocaleString('es-MX', { maximumFractionDigits: 6 })
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return formatoFecha(v)
  return v
}

// Las columnas que se capturan (las calculadas no tienen dato propio)
const capturables = (columnas: ColumnaPersonalizada[]) => columnas.filter((c) => c.tipo !== 'calculada')

// Valores de un borrador (para la vista previa de las calculadas mientras se edita)
const valoresDe = (columnas: ColumnaPersonalizada[], b: Borrador) =>
  Object.fromEntries(capturables(columnas).map((c) => [campo(c), aValor(c, b[campo(c)] ?? '')]))

function ver(c: ColumnaPersonalizada, v: unknown, cat: Catalogos): ReactNode {
  if (v === null || v === undefined || v === '') return <SinValor />
  switch (c.tipo) {
    case 'numero':
      return Number(v).toLocaleString('es-MX', { maximumFractionDigits: 6 })
    case 'fecha':
      return formatoFecha(String(v))
    case 'si_no':
      return v ? SI : NO
    case 'relacion':
      return cat.relaciones[campo(c)]?.find((o) => o.valor === String(v))?.etiqueta ?? `N. ${v}`
    default:
      return String(v)
  }
}

// enEje: la lista es un eje de una matriz de cruce (sus opciones son niveles y se numeran en la ayuda)
function editar(
  c: ColumnaPersonalizada,
  b: Borrador,
  cambiar: (campo: string, valor: string) => void,
  cat: Catalogos,
  enEje: boolean,
) {
  const k = campo(c)
  switch (c.tipo) {
    case 'fecha':
      return <CampoFecha valor={b[k]} onChange={(v) => cambiar(k, v)} etiqueta={c.nombre} />
    case 'opciones': {
      const opciones = c.opciones.map((o) => ({ valor: o, etiqueta: o }))
      const alCambiar = (v: string) => cambiar(k, v)
      // Con alguna opción descrita: el botón "i", como en las escalas de las matrices
      if (!c.opciones.some((o) => c.descripciones[o]))
        return <CampoSelect valor={b[k]} opciones={opciones} onChange={alCambiar} etiqueta={c.nombre} />
      return (
        <CampoEscala
          valor={b[k]}
          opciones={opciones}
          escala={c.opciones.map((o, i) => ({
            numero: i + 1,
            valor: enEje ? `${i + 1}: ${o}` : o,
            descripcion: c.descripciones[o] ?? '',
          }))}
          onChange={alCambiar}
          etiqueta={c.nombre}
        />
      )
    }
    case 'si_no':
      return (
        <CampoSelect
          valor={b[k]}
          opciones={[SI, NO].map((o) => ({ valor: o, etiqueta: o }))}
          onChange={(v) => cambiar(k, v)}
          etiqueta={c.nombre}
        />
      )
    case 'relacion':
      return (
        <CampoBuscable
          valor={b[k]}
          opciones={cat.relaciones[k] ?? []}
          onChange={(v) => cambiar(k, v)}
          etiqueta={c.nombre}
          vacio="Escribe para buscar"
        />
      )
    default:
      return (
        <CampoEntrada
          valor={b[k]}
          onChange={(v) => cambiar(k, v)}
          etiqueta={c.nombre}
          placeholder={c.tipo === 'numero' ? '0' : undefined}
        />
      )
  }
}

// ── Importar desde Excel: el texto de una celda del archivo → el del formulario (o qué tiene de malo)

// Fecha de un archivo → "aaaa-mm-dd": dd/mm/aaaa (como la muestra el sitio), aaaa-mm-dd o el número de días con
// que Excel guarda las fechas (desde el 30/12/1899)
function fechaDe(t: string): string | null {
  const iso = (a: number, m: number, d: number) => {
    const f = new Date(Date.UTC(a, m - 1, d))
    if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null
    return `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }
  let m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m) return iso(Number(m[3]), Number(m[2]), Number(m[1]))
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/)
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]))
  if (/^\d{1,6}(\.\d+)?$/.test(t) && Number(t) >= 1) {
    const f = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(t)) * 86400000)
    return iso(f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate())
  }
  return null
}

function importable(c: ColumnaPersonalizada, cat: Catalogos): CampoImportable<Borrador> {
  const k = campo(c)
  const convertir = (texto: string): ReturnType<CampoImportable<Borrador>['convertir']> => {
    const t = texto.trim()
    // Celdas sin dato como las exporta el sitio ("—"; "NA" en una fecha)
    if (t === '' || t === '—' || (c.tipo === 'fecha' && t.toUpperCase() === 'NA')) return { valor: '' }
    switch (c.tipo) {
      case 'numero': {
        // "1,234.5" (como lo muestra el sitio) o "12,5"
        const n = numero(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t)
        return n === null ? { error: `«${t}» no es un número` } : { valor: String(n) }
      }
      case 'fecha': {
        const f = fechaDe(t)
        return f ? { valor: f, ver: formatoFecha(f) } : { error: `«${t}» no es una fecha (dd/mm/aaaa)` }
      }
      case 'opciones': {
        const o = c.opciones.find((x) => normalizar(x) === normalizar(t))
        return o ? { valor: o } : { error: `«${t}» no es una de las opciones (${c.opciones.join(', ')})` }
      }
      case 'si_no': {
        const n = normalizar(t)
        if (['si', 's', 'x', 'true', 'verdadero', '1'].includes(n)) return { valor: SI }
        if (['no', 'n', 'false', 'falso', '0'].includes(n)) return { valor: NO }
        return { error: `«${t}» no es Sí o No` }
      }
      case 'relacion': {
        // El número del registro ("3", "N. 3"), como lo muestra el sitio ("N. 3 · Aceite usado") o su nombre
        const opciones = cat.relaciones[k] ?? []
        const num = t.match(/^(?:N\.\s*)?(\d+)(?:\s*·.*)?$/i)
        const porNumero = num ? opciones.find((o) => o.valor === num[1]) : undefined
        if (porNumero) return { valor: porNumero.valor }
        // Sin "N. 3 · " y, en las matrices, también sin el proceso del final ("Derrame… (Entrega de Producto…)")
        const nombre = (o: { etiqueta: string }) => o.etiqueta.replace(/^N\. \d+ · /, '')
        const buscado = normalizar(t)
        let iguales = opciones.filter((o) => normalizar(nombre(o)) === buscado)
        if (!iguales.length) iguales = opciones.filter((o) => normalizar(nombre(o).replace(/\s*\([^)]*\)$/, '')) === buscado)
        if (iguales.length === 1) return { valor: iguales[0].valor }
        return {
          error: iguales.length > 1 ? `hay varios registros «${t}»; usa su número (N.)` : `no hay un registro «${t}» para relacionar`,
        }
      }
      default:
        return { valor: t }
    }
  }
  return { campo: k, titulo: c.nombre, convertir }
}

// Lo guardado → texto del formulario
function aTexto(c: ColumnaPersonalizada, v: unknown) {
  if (v === null || v === undefined) return ''
  if (c.tipo === 'si_no') return v ? SI : NO
  return String(v)
}

// Texto del formulario → lo que se guarda (vacío = null)
function aValor(c: ColumnaPersonalizada, t: string): string | number | boolean | null {
  const limpio = t.trim()
  if (limpio === '') return null
  if (c.tipo === 'numero') return numero(limpio)
  if (c.tipo === 'relacion') return Number(limpio)
  if (c.tipo === 'si_no') return limpio === SI
  return limpio
}

// Columna de la tabla para una columna definida desde el sitio. Las calculadas se muestran (también como vista
// previa al editar) con su valor calculado a partir del registro; no se capturan.
// todasLasColumnas: las de la tabla o matriz (para los cálculos). deCat: los catálogos de estas columnas.
function columnaDe<R, B, C>(
  c: ColumnaPersonalizada,
  todasLasColumnas: ColumnaPersonalizada[],
  deCat: (cat: C) => Catalogos,
) {
  const fila = (r: R) => r as unknown as Record<string, unknown>
  if (c.tipo === 'calculada') {
    return {
      titulo: c.nombre,
      className: 'centro',
      ver: (r: R, cat: C) => verCalculado(calcularFila(todasLasColumnas, fila(r), deCat(cat).conteos)[campo(c)]),
      editar: (b: B, _cambiar: (campo: keyof B, valor: string) => void, cat: C) => (
        <span className="valor-calculado" title="Se calcula solo">
          {verCalculado(
            calcularFila(
              todasLasColumnas,
              // En una matriz, también sus columnas originales (como están en el formulario)
              { ...(b as unknown as Borrador), ...valoresDe(todasLasColumnas, b as unknown as Borrador) },
              deCat(cat).conteos,
            )[
              campo(c)
            ],
          )}
        </span>
      ),
    }
  }
  const enEje = todasLasColumnas.some(
    (m) => m.calculo?.tipo === 'matriz' && [m.calculo.eje_y, m.calculo.eje_x].includes(campo(c)),
  )
  return {
    // Las obligatorias no se marcan: solo no se puede guardar el registro si les falta el dato
    titulo: c.nombre,
    className: c.tipo === 'numero' || c.tipo === 'si_no' || c.tipo === 'fecha' ? 'centro' : undefined,
    ver: (r: R, cat: C) => ver(c, fila(r)[campo(c)], deCat(cat)),
    editar: (b: B, cambiar: (campo: keyof B, valor: string) => void, cat: C) =>
      editar(c, b as unknown as Borrador, (k, v) => cambiar(k as keyof B, v), deCat(cat), enEje),
  }
}

// Con "Permitir comentario": el botón "i" en la celda y junto al campo (por su campo "c<id>")
function conSuComentario<R, B, C>(col: ReturnType<typeof columnaDe<R, B, C>>, c: ColumnaPersonalizada) {
  return c.comentario ? conComentario<R, B, C>(col, campo(c), c.nombre) : col
}

// todas: las tablas creadas (para nombrar los registros de las relaciones con otra tabla creada)
// panel: lo que va arriba de la tabla (descripción y acciones de la tabla)
export function moduloDeTabla(
  t: TablaPersonalizada,
  todas: TablaPersonalizada[],
  panel?: (ctx: ContextoFila) => ReactNode,
): Modulo<RegistroLibre, Datos, Borrador, Catalogos> {
  const columnas = visibles(t)
  const datos = capturables(columnas)
  // Los comentarios (botón "i"), si la base ya tiene su columna (migración 20261222020000)
  const registros = tablaRegistros<RegistroLibre, Datos>(tablaFisica(t.id), ['id', ...datos.map(campo)].join(', '), {}, [
    CAMPO_COMENTARIOS,
  ])
  const vacio = () => ({ ...Object.fromEntries(datos.map((c) => [campo(c), ''])), [CAMPO_COMENTARIOS]: '' })

  return {
    nombre: t.nombreRegistro,
    textoVacio: `Todavía no hay registros en «${t.nombre}». Usa el botón + para agregar uno.`,
    grupos: [
      {
        titulo: '',
        columnas: [
          { titulo: 'N.', className: 'centro col-n', ver: (r) => r.id, editar: () => <SinValor /> },
          ...columnas.map((c) =>
            conSuComentario(columnaDe<RegistroLibre, Borrador, Catalogos>(c, t.columnas, (cat) => cat), c),
          ),
        ],
      },
    ],
    sugerencias: () => [],
    // Relaciones y conteos (borrador para editores, publicados en lectura)
    cargarCatalogos: (publicados) => catalogosDe(columnas, todas, publicados),
    historial: registros.historial,
    // Historial: cada campo por el nombre de su columna (también las archivadas, por sus cambios viejos)
    etiquetas: Object.fromEntries(t.columnas.map((c) => [campo(c), c.nombre])),
    listar: registros.listar,
    crear: registros.crear,
    actualizar: registros.actualizar,
    borrar: registros.borrar,
    vacio,
    aBorrador: (r) => ({
      ...Object.fromEntries(datos.map((c) => [campo(c), aTexto(c, r[campo(c)])])),
      [CAMPO_COMENTARIOS]: comentariosABorrador(r[CAMPO_COMENTARIOS]),
    }),
    aDatos: (b) => ({
      ...Object.fromEntries(datos.map((c) => [campo(c), aValor(c, b[campo(c)] ?? '')])),
      [CAMPO_COMENTARIOS]: comentariosADatos(b[CAMPO_COMENTARIOS]),
    }),
    faltantes: (b) =>
      datos.flatMap((c) => {
        const texto = (b[campo(c)] ?? '').trim()
        if (c.obligatoria && texto === '') return [c.nombre]
        if (c.tipo === 'numero' && texto !== '' && numero(texto) === null) return [`${c.nombre} (con un número)`]
        return []
      }),
    confirmarBorrado: (r) => `¿Borrar el registro N. ${r.id} de «${t.nombre}»?`,
    panel: panel ? (_cat, ctx) => panel(ctx) : undefined,
    // Las columnas que se capturan (las calculadas se calculan solas)
    importar: (cat) => datos.map((c) => importable(c, cat)),
  }
}

// ───────────── Matrices originales con columnas propias ─────────────

// Matrices con estructura editable: su nombre y las columnas originales que se pueden ocultar (las mismas que
// acepta la base en matriz_ocultables: no alimentan cálculos, Información Visual ni relaciones, ni son obligatorias)
export const MATRICES_EDITABLES: Record<MatrizEditable, { nombre: string; ocultables: string[] }> = {
  riesgos: {
    nombre: 'Matriz de Riesgos',
    ocultables: ['Fecha de incorporación', 'Fuente / Actividad', 'Causa', 'Consecuencia / Impacto', 'Control'],
  },
  oportunidades: { nombre: 'Evaluación de Oportunidades', ocultables: ['Antecedentes'] },
  aspectos_ambientales: {
    nombre: 'Matriz de Aspectos e Impactos Ambientales',
    ocultables: ['¿El aspecto es real o potencial?', 'Controles operacionales (actuales) y otras medidas aplicadas'],
  },
}

// Columnas originales que puede usar una calculada de cada matriz (las mismas que acepta la base en
// calculo_originales, migración 20261222070000): campo, encabezado original y qué dan. En el diseñador su clave es
// "o:<campo>"; se guardan con el campo, que ya viene en cada registro. Sin listas: la matriz de cruce sigue solo con
// columnas propias de lista.
type Original = { campo: string; titulo: string; salida: 'numero' | 'fecha' | 'texto' }
export const ORIGINALES_CALCULO: Record<MatrizEditable, Original[]> = {
  riesgos: [
    { campo: 'fecha_incorporacion', titulo: 'Fecha de incorporación', salida: 'fecha' },
    { campo: 'tipo_riesgo', titulo: 'Tipo de riesgo', salida: 'texto' },
    { campo: 'fuente_actividad', titulo: 'Fuente / Actividad', salida: 'texto' },
    { campo: 'evento_riesgo', titulo: 'Evento / Riesgo', salida: 'texto' },
    { campo: 'causa', titulo: 'Causa', salida: 'texto' },
    { campo: 'consecuencia_impacto', titulo: 'Consecuencia / Impacto', salida: 'texto' },
    { campo: 'severidad', titulo: 'Severidad', salida: 'numero' },
    { campo: 'probabilidad', titulo: 'Probabilidad', salida: 'numero' },
    { campo: 'folio', titulo: 'Folio (acciones)', salida: 'texto' },
    { campo: 'efectividad', titulo: 'Efectividad en el Periodo', salida: 'texto' },
    { campo: 'fecha_ocurrencia', titulo: 'Fecha de ocurrencia', salida: 'fecha' },
    { campo: 'acciones_cerradas', titulo: 'Acciones cerradas', salida: 'fecha' },
  ],
  oportunidades: [
    { campo: 'enfoque', titulo: 'Enfoque', salida: 'texto' },
    { campo: 'fecha_incorporacion', titulo: 'Fecha de Incorporación', salida: 'fecha' },
    { campo: 'antecedentes', titulo: 'Antecedentes', salida: 'texto' },
    { campo: 'origen', titulo: 'Origen', salida: 'texto' },
    { campo: 'oportunidad', titulo: '¿Cuál es la Oportunidad?', salida: 'texto' },
    { campo: 'impacto', titulo: 'Impacto', salida: 'numero' },
    { campo: 'tiempo', titulo: 'Tiempo de Implementación', salida: 'numero' },
    { campo: 'folio', titulo: 'Folio asignado (en caso que se tome la oportunidad)', salida: 'texto' },
    { campo: 'vigencia', titulo: 'Vigencia de OP', salida: 'fecha' },
  ],
  aspectos_ambientales: [
    { campo: 'proceso', titulo: 'Proceso', salida: 'texto' },
    { campo: 'actividad_principal', titulo: 'Actividad', salida: 'texto' },
    { campo: 'actividad_sub', titulo: 'Subactividad', salida: 'texto' },
    { campo: 'estado_proceso', titulo: 'Estado del proceso (normal, anormal, emergencia)', salida: 'texto' },
    { campo: 'aspecto', titulo: 'Aspecto ambiental (causa)', salida: 'texto' },
    { campo: 'real_potencial', titulo: '¿El aspecto es real o potencial?', salida: 'texto' },
    { campo: 'impacto', titulo: 'Impacto ambiental (consecuencia)', salida: 'texto' },
    { campo: 'tipo_impacto', titulo: 'Tipo de impacto (benéfico/adverso)', salida: 'texto' },
    { campo: 'frecuencia', titulo: 'Frecuencia', salida: 'numero' },
    { campo: 'severidad', titulo: 'Severidad', salida: 'numero' },
    { campo: 'folio', titulo: 'Folio', salida: 'texto' },
    { campo: 'efectividad', titulo: 'Efectividad', salida: 'texto' },
    { campo: 'tipo_relacion', titulo: 'Tipo de relación con el riesgo', salida: 'texto' },
    { campo: 'fecha_relacion', titulo: 'Fecha de relación', salida: 'fecha' },
  ],
}

// Títulos de grupo de las matrices ("Identificación de riesgos"…): se renombran en "Editar estructura" y se guardan
// en columnas_matriz con la clave "grupo:<título original>" (sin migración: es un encabezado más)
export const PREFIJO_GRUPO = 'grupo:'
// Título del grupo de las columnas propias
export const GRUPO_PROPIAS = 'Información adicional'

// Títulos de grupo originales de un módulo (en orden), más el de las columnas propias si la matriz usa grupos
export const gruposDe = (m: { grupos: { titulo: string }[] }) => {
  const titulos = m.grupos.map((g) => g.titulo).filter(Boolean)
  return titulos.length ? [...titulos, GRUPO_PROPIAS] : []
}

// Encabezados originales de un módulo (en orden), para "Editar estructura"
export const encabezadosDe = (m: { grupos: { columnas: { titulo: string }[] }[] }) =>
  m.grupos.flatMap((g) => g.columnas.map((c) => c.titulo))

type ConPropias<C> = { base: C; propias: Catalogos }

// Un módulo de matriz con sus columnas propias al final (grupo "Información adicional") y sus encabezados
// cambiados u ocultos. Las columnas originales siguen funcionando igual: reciben sus catálogos de siempre.
export function conColumnasPropias<R extends Registro, I, B, C>(
  m: Modulo<R, I, B, C>,
  tabla: MatrizEditable,
  propias: ColumnaPersonalizada[],
  originales: ColumnaOriginal[],
  todas: TablaPersonalizada[],
): Modulo<R, I, B, ConPropias<C>> {
  const columnas = propias.filter((c) => !c.archivada)
  const cambio = new Map(originales.map((o) => [o.clave, o]))
  const adaptar = (c: Columna<R, B, C>): Columna<R, B, ConPropias<C>> => {
    const titulo = cambio.get(c.titulo)?.titulo ?? c.titulo
    const col: Columna<R, B, ConPropias<C>> = {
      ...c,
      titulo,
      ver: (r, cat, ctx) => c.ver(r, cat.base, ctx),
      editar: (b, cambiar, cat) => c.editar(b, cambiar, cat.base),
    }
    // "Permitir comentario": por su encabezado original (el que no cambia)
    return cambio.get(c.titulo)?.comentario ? conComentario(col, c.titulo, titulo) : col
  }
  // Título de grupo cambiado en "Editar estructura" (o el original)
  const tituloGrupo = (t: string) => (t ? (cambio.get(PREFIJO_GRUPO + t)?.titulo ?? t) : t)
  const grupos: Grupo<R, B, ConPropias<C>>[] = m.grupos
    .map((g) => ({ ...g, titulo: tituloGrupo(g.titulo), columnas: g.columnas.filter((c) => !cambio.get(c.titulo)?.oculta).map(adaptar) }))
    .filter((g) => g.columnas.length > 0)
  if (columnas.length) {
    grupos.push({
      // Con encabezados agrupados, el grupo nuevo también lleva el suyo
      titulo: m.grupos.some((g) => g.titulo) ? tituloGrupo(GRUPO_PROPIAS) : '',
      columnas: columnas.map((c) =>
        conSuComentario(columnaDe<R, B, ConPropias<C>>(c, propias, (cat) => cat.propias), c),
      ),
    })
  }

  // Las que tienen dato propio (las calculadas no)
  const datos = capturables(columnas)
  const campos = datos.map(campo)
  // Los valores de las columnas propias de cada registro (se leen aparte: el módulo pide solo las suyas)
  async function propiasDe(publicados: boolean) {
    if (!campos.length) return new Map<number, Record<string, unknown>>()
    const origen = publicados ? `${tabla}_publicados` : tabla
    const { data, error } = await supabase.from(origen).select(['id', ...campos].join(', '))
    if (error) throw new Error(`Columnas propias: ${error.message}`)
    return new Map((data as unknown as Record<string, unknown>[]).map((f) => [f.id as number, f]))
  }
  const conDatos = (r: R, datos: I) => ({
    ...r,
    ...Object.fromEntries(campos.map((k) => [k, (datos as Record<string, unknown>)[k] ?? null])),
  })

  return {
    ...m,
    grupos,
    // Historial: los encabezados como se ven (cambiados) y las columnas propias por su nombre (también archivadas)
    etiquetas: {
      ...Object.fromEntries(Object.entries(m.etiquetas ?? {}).map(([k, v]) => [k, cambio.get(v)?.titulo ?? v])),
      ...Object.fromEntries(propias.map((c) => [campo(c), c.nombre])),
    },
    sugerencias: (cat) => m.sugerencias(cat.base),
    cargarCatalogos: async (publicados) => ({
      base: await m.cargarCatalogos(publicados),
      propias: await catalogosDe(columnas, todas, publicados),
    }),
    listar: async (publicados) => {
      const [registros, valores] = await Promise.all([m.listar(publicados), propiasDe(publicados)])
      return registros.map((r) => ({ ...r, ...(valores.get(r.id) ?? {}) }))
    },
    crear: async (datos) => conDatos(await m.crear(datos), datos),
    actualizar: async (id, datos) => conDatos(await m.actualizar(id, datos), datos),
    // Los comentarios (botón "i") van todos juntos en "comentarios" (los lee y guarda el módulo de la matriz)
    vacio: () => ({ ...m.vacio(), ...Object.fromEntries(campos.map((k) => [k, ''])), [CAMPO_COMENTARIOS]: '' }),
    aBorrador: (r) => ({
      ...m.aBorrador(r),
      ...Object.fromEntries(
        datos.map((c) => [campo(c), aTexto(c, (r as unknown as Record<string, unknown>)[campo(c)])]),
      ),
      [CAMPO_COMENTARIOS]: comentariosABorrador((r as unknown as Record<string, unknown>)[CAMPO_COMENTARIOS]),
    }),
    aDatos: (b) => ({
      ...m.aDatos(b),
      ...Object.fromEntries(datos.map((c) => [campo(c), aValor(c, (b as unknown as Borrador)[campo(c)] ?? '')])),
      [CAMPO_COMENTARIOS]: comentariosADatos((b as unknown as Borrador)[CAMPO_COMENTARIOS]),
    }),
    faltantes: (b) => [
      ...m.faltantes(b),
      ...datos.flatMap((c) => {
        const texto = ((b as unknown as Borrador)[campo(c)] ?? '').trim()
        if (c.obligatoria && texto === '') return [c.nombre]
        if (c.tipo === 'numero' && texto !== '' && numero(texto) === null) return [`${c.nombre} (con un número)`]
        return []
      }),
    ],
    panel: m.panel ? (cat, ctx) => m.panel!(cat.base, ctx) : undefined,
    // Las matrices no se cargan desde Excel (solo las tablas creadas)
    importar: undefined,
  }
}

// Registros de una tabla creada con sus calculadas ya calculadas, y los nombres de los registros relacionados
// (para la Información Visual). Editores: el borrador; modo lectura: lo publicado.
export async function cargarDatosTabla(t: TablaPersonalizada, todas: TablaPersonalizada[], publicados: boolean) {
  const m = moduloDeTabla(t, todas)
  const [cat, registros] = await Promise.all([m.cargarCatalogos(publicados), m.listar(publicados)])
  const filas = registros.map((r) => ({ ...r, ...calcularFila(t.columnas, r, cat.conteos) }) as Record<string, unknown>)
  return { filas, relaciones: cat.relaciones }
}
