import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import AccionesTabla from './components/AccionesTabla/AccionesTabla'
import AvisoCarga from './components/AvisoCarga/AvisoCarga'
import PantallaCarga from './components/PantallaCarga/PantallaCarga'
import BarraSesion from './components/BarraSesion/BarraSesion'
import EncabezadoSitio, { type Miga } from './components/EncabezadoSitio/EncabezadoSitio'
import PieSitio from './components/PieSitio/PieSitio'
import Bienvenida from './components/Bienvenida/Bienvenida'
import Confirmacion from './components/Confirmacion/Confirmacion'
import InicioSesion from './components/InicioSesion/InicioSesion'
import PanelRegistros from './components/PanelRegistros/PanelRegistros'
import { MATRICES_ASPECTOS, areasAspectos, type MatrizAspectos } from './config/aspectos'
import { CRITERIOS } from './config/criterios'
import {
  DOCUMENTOS,
  DOCUMENTOS_PORTADA,
  IDIOMAS,
  NORMAS,
  claveCertificado,
  menuNorma,
  type ClaveDocumento,
  type Idioma,
  type MenuNorma,
  type Norma,
} from './config/documentos'
import { MATRICES_OPORTUNIDADES, type MatrizOportunidades } from './config/matricesOportunidades'
import { MATRICES_RIESGOS, procesosRiesgos, type MatrizRiesgos } from './config/matricesRiesgos'
import { alEditarDatos, registrarCreados, vistaArea, vistaProceso } from './config/procesosCreados'
import { conColumnasPropias, encabezadosDe, gruposDe, moduloDeTabla } from './config/tablasPersonalizadas'
import { useDisposicion } from './hooks/useDisposicion'
import type { Personalizacion } from './services/disposicion'
import { usePublicacion } from './hooks/usePublicacion'
import { useSesion } from './hooks/useSesion'
import { useCreados } from './hooks/useCreados'
import {
  crearElemento,
  crearProceso,
  documentoDe,
  eliminarElemento,
  guardarDatosProceso,
  menuDePagina,
  moverElemento,
} from './services/elementos'
import DatosProceso from './components/DatosProceso/DatosProceso'
import type { DestinoMover } from './components/MoverElemento/MoverElemento'
import { cerrarSesion } from './services/sesion'
import type { ClaveCriterios } from './types/criterios'
import type { DatosProceso as Datos, ElementoCreado, MatrizEditable, TipoElemento } from './types/tablas'
import type { Modulo, Registro } from './types/registros'
import { hojaDeModulo } from './utils/hojaModulo'

// Los paneles de Información Visual se descargan solo cuando alguien los abre (aligera la carga inicial)
const InformacionRiesgos = lazy(() => import('./components/InformacionRiesgos/InformacionRiesgos'))
const InformacionAspectos = lazy(() => import('./components/InformacionAspectos/InformacionAspectos'))
const InformacionOportunidades = lazy(() => import('./components/InformacionOportunidades/InformacionOportunidades'))
const DocumentoArchivo = lazy(() => import('./components/DocumentoArchivo/DocumentoArchivo'))
const CriteriosTabla = lazy(() => import('./components/CriteriosTabla/CriteriosTabla'))
const CriteriosEvaluacion = lazy(() => import('./components/CriteriosEvaluacion/CriteriosEvaluacion'))
const DisenadorTabla = lazy(() => import('./components/DisenadorTabla/DisenadorTabla'))
const InformacionTabla = lazy(() => import('./components/InformacionTabla/InformacionTabla'))
const Usuarios = lazy(() => import('./components/Usuarios/Usuarios'))
const PendientesProcesos = lazy(() => import('./components/PendientesProcesos/PendientesProcesos'))
const RespaldoExcel = lazy(() => import('./components/RespaldoExcel/RespaldoExcel'))
const ActividadReciente = lazy(() => import('./components/ActividadReciente/ActividadReciente'))
const GuiaUso = lazy(() => import('./components/GuiaUso/GuiaUso'))

// Menús: inicio → riesgos / oportunidades / ambiental (submenús, con Información Visual al final)
type Vista =
  | 'inicio'
  | 'riesgos'
  | 'informacion'
  | 'informacion_aspectos'
  | 'oportunidades_menu'
  | 'informacion_oportunidades'
  | 'ambiental'
  | MatrizRiesgos
  | MatrizAspectos
  | MatrizOportunidades
  | ClaveDocumento
  | 'certificados'
  | MenuNorma
  | VistaCriterios
  | 'crear_tabla'
  | VistaCreada
  | `estructura_${number}`
  | `estructura_matriz_${MatrizEditable}`
  | `informacion_tabla_${number}`
  | `evaluacion_tabla_${number}`
  | 'usuarios'
  | 'pendientes_riesgos'
  | 'respaldo'
  | 'actividad'
  | 'guia'

// Criterios de evaluación de cada sección (matriz, niveles, escalas y cálculo automático)
type VistaCriterios = `criterios_${ClaveCriterios}`
const criteriosDeVista = (v: Vista) =>
  v.startsWith('criterios_') ? CRITERIOS[v.slice('criterios_'.length) as ClaveCriterios] : undefined
// Menú desde el que se abre cada uno
const MENU_CRITERIOS: Record<ClaveCriterios, Vista> = {
  riesgos: 'riesgos',
  oportunidades: 'oportunidades_menu',
  aspectos: 'ambiental',
}
const CRITERIOS_EVALUACION = 'Criterios de evaluación'
// Columnas de la matriz (encabezados, ocultar y columnas propias), solo editores
const EDITAR_ESTRUCTURA = 'Editar estructura'
// Pendientes de la Matriz de Riesgos de todos los procesos, solo editores
const PENDIENTES = 'Pendientes'
// Todas las matrices y tablas creadas en un solo Excel, solo editores
const RESPALDO = 'Respaldo en Excel'
// Los últimos cambios de todas las tablas juntos, solo editores
const ACTIVIDAD = 'Actividad reciente'
const GUIA = 'Guía de uso'

// Lo creado desde el sitio con "Crear": páginas con botones (su vista es también la clave de su menú),
// tablas (por id de tabla), archivos (por id de botón) y procesos y áreas (su matriz, config/procesosCreados.tsx)
type VistaCreada = `menu_${number}` | `tabla_${number}` | `archivo_${number}` | `proceso_${number}` | `aspectos_area_${number}`
const vistaDe = (e: ElementoCreado): VistaCreada =>
  e.tipo === 'menu'
    ? (menuDePagina(e.id) as VistaCreada)
    : e.tipo === 'tabla'
      ? `tabla_${e.tablaId ?? 0}`
      : e.tipo === 'proceso'
        ? (vistaProceso(e.id) as VistaCreada)
        : e.tipo === 'area'
          ? (vistaArea(e.id) as VistaCreada)
          : `archivo_${e.id}`
const esVistaCreada = (v: Vista): v is VistaCreada => /^(menu|tabla|archivo|proceso|aspectos_area)_\d+$/.test(v)
// Un proceso o un área creada: su botón no se mueve a otro menú
const esProcesoCreado = (e: ElementoCreado) => e.tipo === 'proceso' || e.tipo === 'area'

const esMatrizRiesgos = (v: Vista): v is MatrizRiesgos => v in MATRICES_RIESGOS
const esMatrizAspectos = (v: Vista): v is MatrizAspectos => v in MATRICES_ASPECTOS
const esMatrizOportunidades = (v: Vista): v is MatrizOportunidades => v in MATRICES_OPORTUNIDADES
const esDocumento = (v: Vista): v is ClaveDocumento => v in DOCUMENTOS
const normaDeMenu = (v: Vista) => (Object.keys(NORMAS) as Norma[]).find((n) => menuNorma(n) === v)

// Acceso discreto de editores: tusitio/#editar abre el formulario de inicio de sesión.
// Con "#" funciona en cualquier hosting sin configurar redirecciones.
const HASH_EDITAR = '#editar'
const pideAcceso = () => window.location.hash === HASH_EDITAR

function quitarHash() {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}

function App() {
  const [vista, setVista] = useState<Vista>('inicio')
  const ir = (v: Vista) => () => setVista(v)
  const { editor, admin, lista: sesionLista } = useSesion()
  const publicacion = usePublicacion(editor)
  const disposicion = useDisposicion(editor)
  const creados = useCreados(editor)
  // Los procesos y áreas creados entran a las listas de matrices antes de armar los menús
  useMemo(() => registrarCreados(creados.elementos, creados.datos), [creados.elementos, creados.datos])
  // Proceso o área por crear (después de elegir nombre y tipo en "Crear") y de cuál se editan los datos
  const [nuevoProceso, setNuevoProceso] = useState<{ tipo: 'proceso' | 'area'; nombre: string } | null>(null)
  const [editandoDatos, setEditandoDatos] = useState<number | null>(null)
  useEffect(() => alEditarDatos(setEditandoDatos), [])
  const [acceso, setAcceso] = useState(pideAcceso)
  // Tabla nueva en diseño: en qué menú irá su botón y con qué nombre
  const [nuevaTabla, setNuevaTabla] = useState<{ menu: string; nombre: string } | null>(null)

  // Botón creado que corresponde a una vista (página, tabla o archivo)
  const elementoDe = (v: Vista) => creados.elementos.find((e) => vistaDe(e) === v)

  // ── Botones originales (los del código) de cada menú. En el Modo editor, el ojo los oculta (y también a los
  // creados) sin borrar nada, tengan o no información
  type BotonFijo = { titulo: string; vista: Vista }
  function fijos(clave: string): BotonFijo[] {
    switch (clave) {
      case 'inicio':
        return [
          { titulo: 'Matriz de Riesgos', vista: 'riesgos' },
          {
            titulo: 'Evaluación de Oportunidades',
            vista: 'oportunidades_menu',
          },
          {
            titulo: 'Matriz de Aspectos e Impactos Ambientales',
            vista: 'ambiental',
          },
          ...DOCUMENTOS_PORTADA.map((d) => ({
            titulo: DOCUMENTOS[d].titulo,
            vista: d,
          })),
          { titulo: 'Certificados', vista: 'certificados' },
        ]
      case 'riesgos':
        // Los procesos creados son botones creados: no van aquí (sí en Oportunidades, donde salen de ellos)
        return (Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).filter((v) => !MATRICES_RIESGOS[v].creado).map((v) => ({
          titulo: MATRICES_RIESGOS[v].titulo,
          vista: v,
        }))
      case 'ambiental':
        return (Object.keys(MATRICES_ASPECTOS) as MatrizAspectos[]).filter((v) => !MATRICES_ASPECTOS[v].creado).map((v) => ({
          titulo: MATRICES_ASPECTOS[v].titulo,
          vista: v,
        }))
      case 'oportunidades_menu':
        return (Object.keys(MATRICES_OPORTUNIDADES) as MatrizOportunidades[]).map((v) => ({
          titulo: MATRICES_OPORTUNIDADES[v].titulo,
          vista: v,
        }))
      case 'certificados':
        return (Object.keys(NORMAS) as Norma[]).map((n) => ({
          titulo: NORMAS[n],
          vista: menuNorma(n),
        }))
      default: {
        const norma = (Object.keys(NORMAS) as Norma[]).find((n) => menuNorma(n) === clave)
        if (!norma) return []
        return (Object.keys(IDIOMAS) as Idioma[]).map((i) => ({
          titulo: IDIOMAS[i],
          vista: claveCertificado(norma, i),
        }))
      }
    }
  }

  // ── Ruta de la franja superior: de qué menú sale cada pantalla (el mismo al que lleva su flecha "Volver")
  function padreDe(v: Vista): Vista | null {
    if (v === 'inicio') return null
    if (esMatrizRiesgos(v) || v === 'informacion' || v === 'pendientes_riesgos') return 'riesgos'
    if (esMatrizAspectos(v) || v === 'informacion_aspectos') return 'ambiental'
    if (esMatrizOportunidades(v) || v === 'informacion_oportunidades') return 'oportunidades_menu'
    if (esDocumento(v)) return DOCUMENTOS[v].menu
    if (normaDeMenu(v)) return 'certificados'
    const criterios = criteriosDeVista(v)
    if (criterios) return MENU_CRITERIOS[criterios.clave]
    if (v.startsWith('estructura_matriz_')) return MENU_MATRIZ[v.slice('estructura_matriz_'.length) as MatrizEditable]
    if (v === 'crear_tabla') return (nuevaTabla?.menu as Vista | undefined) ?? 'inicio'
    const deTabla = /^(estructura|informacion_tabla|evaluacion_tabla)_(\d+)$/.exec(v)
    if (deTabla) return `tabla_${Number(deTabla[2])}`
    if (esVistaCreada(v)) return (elementoDe(v)?.menu as Vista | undefined) ?? 'inicio'
    return 'inicio'
  }
  // Nombre de cada pantalla: el de su botón en el menú de arriba (con el nombre cambiado en el Modo editor, si lo hay)
  function nombreDe(v: Vista, padre: Vista | null): string {
    if (v === 'inicio') return 'Inicio'
    let original: string
    if (v.startsWith('informacion')) original = 'Información Visual'
    else if (v.startsWith('criterios_') || v.startsWith('evaluacion_tabla_')) original = CRITERIOS_EVALUACION
    else if (v.startsWith('estructura_')) original = EDITAR_ESTRUCTURA
    else if (v === 'usuarios') original = 'Usuarios'
    else if (v === 'pendientes_riesgos') original = PENDIENTES
    else if (v === 'respaldo') original = RESPALDO
    else if (v === 'actividad') original = ACTIVIDAD
    else if (v === 'guia') original = GUIA
    else if (v === 'crear_tabla') original = nuevaTabla?.nombre ?? 'Tabla nueva'
    else if (esVistaCreada(v)) original = elementoDe(v)?.nombre ?? ''
    else original = (padre ? fijos(padre).find((b) => b.vista === v)?.titulo : undefined) ?? ''
    return (padre ? disposicion.personalizacion(padre)?.get(original)?.texto : null) || original
  }
  function migas(v: Vista): Miga[] {
    const ruta: Miga[] = []
    for (let actual: Vista | null = v, vueltas = 0; actual && vueltas < 12; vueltas++) {
      const padre = padreDe(actual)
      ruta.unshift({ titulo: nombreDe(actual, padre), onIr: actual === v ? undefined : ir(actual) })
      actual = padre
    }
    return ruta
  }

  // Procesos y áreas con el nombre de su botón como se ve (para la Información Visual)
  const procesosVisibles = (menu: 'riesgos' | 'oportunidades_menu') =>
    procesosRiesgos().map((p) => ({
      valor: p.proceso,
      etiqueta: nombreDe(menu === 'riesgos' ? p.vista : `oportunidades_${p.vista}`, menu) || p.titulo,
    }))
  const areasVisibles = () =>
    areasAspectos().map((a) => ({ clave: a.clave, etiqueta: nombreDe(a.vista, 'ambiental') || a.etiqueta }))
  // Matrices de riesgos creadas que un área puede relacionar: las que no tienen ya otra área
  function riesgosLibres(area: number | null) {
    const usados = new Set(
      [...creados.datos].filter(([id, d]) => id !== area && d.procesoRiesgos).map(([, d]) => d.procesoRiesgos),
    )
    return creados.elementos
      .filter((e) => e.tipo === 'proceso' && !usados.has(`proceso_${e.id}`))
      .map((e) => ({ valor: `proceso_${e.id}`, etiqueta: nombreDe(vistaProceso(e.id), 'riesgos') }))
  }

  // "Matriz de Riesgos · Manufactura EPS": la ruta sin Inicio (nombre del archivo al exportar una tabla)
  const rutaDe = (v: Vista) =>
    migas(v)
      .slice(1)
      .map((m) => m.titulo)
      .join(' · ')

  // ── "Mover a…" del Modo editor: todos los menús del sitio (originales y páginas creadas) menos el actual.
  // Una página tampoco puede ir dentro de sí misma ni de una de sus páginas (lo vuelve a revisar la base)
  function destinosMover(e: ElementoCreado, actual: string): DestinoMover[] {
    const paginas = creados.elementos.filter((p) => p.tipo === 'menu').map((p) => menuDePagina(p.id))
    const menus = ['inicio', 'riesgos', 'oportunidades_menu', 'ambiental', 'certificados', ...(Object.keys(NORMAS) as Norma[]).map(menuNorma), ...paginas]
    const propia = e.tipo === 'menu' ? menuDePagina(e.id) : null
    const dentroDePropia = (m: string) => {
      for (let actualMenu: string | undefined = m, vueltas = 0; actualMenu && vueltas < 50; vueltas++) {
        if (actualMenu === propia) return true
        actualMenu = creados.elementos.find((p) => p.tipo === 'menu' && menuDePagina(p.id) === actualMenu)?.menu
      }
      return false
    }
    return menus
      .filter((m) => m !== actual && !(propia && dentroDePropia(m)))
      .map((m) => ({
        menu: m,
        nombre: m === 'inicio' ? 'Inicio (portada)' : rutaDe(m as Vista),
        ocupados: [...fijos(m).map((b) => b.titulo), ...creados.elementos.filter((x) => x.menu === m).map((x) => x.nombre)],
      }))
  }

  // Un Modulo por tabla creada; se rehace solo si cambia la lista (useRegistros recarga si cambia el Modulo)
  const modulosTablas = useMemo(
    () =>
      new Map(
        creados.tablas.map((t) => [
          t.id,
          moduloDeTabla(t, creados.tablas, (ctx) => (
            <AccionesTabla
              tabla={t}
              editable={ctx.editable}
              onEditar={() => setVista(`estructura_${t.id}`)}
              onInformacion={t.informacionVisual ? () => setVista(`informacion_tabla_${t.id}`) : undefined}
              onCriterios={() => setVista(`evaluacion_tabla_${t.id}`)}
              onEliminada={async () => {
                const padre = creados.elementos.find((e) => e.tablaId === t.id)?.menu ?? 'inicio'
                setVista(padre as Vista)
                await creados.recargar()
                publicacion.revisar()
              }}
            />
          )),
        ]),
      ),
    // publicacion.revisar y creados.recargar son estables (useCallback)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [creados.tablas, creados.elementos],
  )

  // Módulos de las matrices con sus columnas propias y encabezados cambiados (uno por pantalla; se rehacen
  // solo si cambia la estructura, porque useRegistros recarga cuando cambia el Modulo)
  const modulosMatrices = useMemo(
    // Un caché nuevo cada vez que cambia la estructura (lleva consigo la estructura con la que se armó)
    () => Object.assign(new Map<string, unknown>(), { estructura: [creados.matrices, creados.tablas] }),
    [creados.matrices, creados.tablas],
  )
  function conPropias<R extends Registro, I, B, C>(clave: string, m: Modulo<R, I, B, C>, tabla: MatrizEditable) {
    type Envuelto = ReturnType<typeof conColumnasPropias<R, I, B, C>>
    const guardado = modulosMatrices.get(clave) as { base: unknown; envuelto: Envuelto } | undefined
    // Se rehace también si cambió el módulo base (los datos de un proceso o un área creada)
    let envuelto = guardado?.base === m ? guardado.envuelto : undefined
    if (!envuelto) {
      envuelto = conColumnasPropias(
        m,
        tabla,
        creados.matrices.columnas[tabla] ?? [],
        creados.matrices.originales[tabla] ?? [],
        creados.tablas,
      )
      modulosMatrices.set(clave, { base: m, envuelto })
    }
    return envuelto
  }
  // Primer módulo de cada matriz: de él salen los encabezados originales para "Editar estructura"
  const MODULO_MATRIZ = {
    riesgos: Object.values(MATRICES_RIESGOS)[0].modulo,
    oportunidades: Object.values(MATRICES_OPORTUNIDADES)[0].modulo,
    aspectos_ambientales: Object.values(MATRICES_ASPECTOS)[0].modulo,
  }
  const MENU_MATRIZ: Record<MatrizEditable, Vista> = {
    riesgos: 'riesgos',
    oportunidades: 'oportunidades_menu',
    aspectos_ambientales: 'ambiental',
  }

  // Algo creado que ya no existe o que no se puede ver (p. ej. sin publicar, al cerrar sesión): a la portada
  const infoTabla = vista.startsWith('informacion_tabla_')
    ? creados.tablas.find((t) => `informacion_tabla_${t.id}` === vista && t.informacionVisual)
    : undefined
  // Criterios de evaluación de una tabla creada (todas tienen al menos el resaltado de cambios)
  const criteriosTabla = vista.startsWith('evaluacion_tabla_')
    ? creados.tablas.find((t) => `evaluacion_tabla_${t.id}` === vista)
    : undefined
  // Si algo no se pudo cargar no se sabe si de verdad no existe: no se sale de la pantalla
  const vistaPerdida =
    creados.lista &&
    !creados.error &&
    ((esVistaCreada(vista) && !elementoDe(vista)) ||
      (vista.startsWith('informacion_tabla_') && !infoTabla) ||
      (vista.startsWith('evaluacion_tabla_') && !criteriosTabla))
  // "Usuarios" sin ser administrador, o "Pendientes", "Respaldo", "Actividad reciente" o "Guía de uso" sin ser editor (p. ej. al cerrar sesión): a la portada
  const sinPermiso =
    (vista === 'usuarios' && !admin) || ((vista === 'pendientes_riesgos' || vista === 'respaldo' || vista === 'actividad' || vista === 'guia') && !editor)
  useEffect(() => {
    if (vistaPerdida || sinPermiso) setVista('inicio')
  }, [vistaPerdida, sinPermiso])

  // Por si se escribe #editar con la página ya abierta
  useEffect(() => {
    const revisar = () => setAcceso(pideAcceso())
    window.addEventListener('hashchange', revisar)
    return () => window.removeEventListener('hashchange', revisar)
  }, [])

  // Pantalla de carga hasta saber quién entra y qué botones se ven (orden, ocultos y creados), para que no aparezca
  // un momento lo que después se oculta. Si algo tarda más de 10 s, se muestra lo que haya
  const [sinEsperar, setSinEsperar] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSinEsperar(true), 10000)
    return () => clearTimeout(t)
  }, [])
  const cargando = !sinEsperar && (!sesionLista || !disposicion.listo || !creados.alDia)

  function cerrarAcceso() {
    quitarHash()
    setAcceso(false)
  }

  // Todas las matrices de cada proceso o área y todas las tablas creadas (también las ocultas o sin publicar), con
  // sus columnas propias, como se ven en pantalla: para el respaldo y la actividad reciente
  function tablasDelSitio() {
    const de = <R extends Registro, I, B, C>(vista: Vista, hoja: string, titulo: string, modulo: Modulo<R, I, B, C>) => ({
      hoja,
      titulo,
      leer: (nombre: string, subtitulo: string) => hojaDeModulo(modulo, nombre, titulo, subtitulo),
      destino: modulo.historial
        ? {
            ...modulo.historial,
            titulo,
            nombre: modulo.nombre,
            etiquetas: modulo.etiquetas ?? {},
            onAbrir: ir(vista),
          }
        : null,
    })
    return [
      ...(Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((v) =>
        de(v, `Riesgos · ${MATRICES_RIESGOS[v].titulo}`, rutaDe(v), conPropias(v, MATRICES_RIESGOS[v].modulo, 'riesgos')),
      ),
      ...(Object.keys(MATRICES_OPORTUNIDADES) as MatrizOportunidades[]).map((v) =>
        de(
          v,
          `Oportunidades · ${MATRICES_OPORTUNIDADES[v].titulo}`,
          rutaDe(v),
          conPropias(v, MATRICES_OPORTUNIDADES[v].modulo, 'oportunidades'),
        ),
      ),
      ...(Object.keys(MATRICES_ASPECTOS) as MatrizAspectos[]).map((v) =>
        de(
          v,
          `Aspectos · ${MATRICES_ASPECTOS[v].titulo}`,
          rutaDe(v),
          conPropias(v, MATRICES_ASPECTOS[v].modulo, 'aspectos_ambientales'),
        ),
      ),
      ...creados.tablas.flatMap((t) => {
        const modulo = modulosTablas.get(t.id)
        const boton = creados.elementos.find((e) => e.tablaId === t.id)
        const vista: Vista = boton ? vistaDe(boton) : `tabla_${t.id}`
        return modulo ? [de(vista, t.nombre, boton ? rutaDe(vista) : t.nombre, modulo)] : []
      }),
    ]
  }

  function pantalla() {
    const editable = editor !== null
    // Orden, nombres, colores y título de un menú y, para editores, el "Modo editor"
    const menu = (clave: string) => ({
      // Botones originales del menú (los ocultos, originales o creados, los quita Bienvenida)
      opciones: fijos(clave).map((b) => ({ titulo: b.titulo, onAbrir: ir(b.vista) })),
      orden: disposicion.orden(clave),
      personalizacion: disposicion.personalizacion(clave),
      ocultos: disposicion.ocultos(clave),
      // Botones creados en este menú
      extras: creados.elementos
        .filter((e) => e.menu === clave)
        .map((e) => ({
          titulo: e.nombre,
          onAbrir: ir(vistaDe(e)),
          onEliminar: async () => {
            await eliminarElemento(e.id)
            await creados.recargar()
            publicacion.revisar()
          },
          mover: editable && !esProcesoCreado(e)
            ? {
                destinos: destinosMover(e, clave),
                onMover: async (destino: string) => {
                  await moverElemento(e.id, destino)
                  await Promise.all([creados.recargar(), disposicion.recargar()])
                  publicacion.revisar()
                },
              }
            : undefined,
        })),
      editor: editable
        ? {
            especial: clave === 'riesgos' ? ('proceso' as const) : clave === 'ambiental' ? ('area' as const) : undefined,
            onCrear: async (nombre: string, tipo: TipoElemento) => {
              if (tipo === 'proceso' || tipo === 'area') {
                setNuevoProceso({ tipo, nombre })
                return
              }
              if (tipo === 'tabla') {
                setNuevaTabla({ menu: clave, nombre })
                setVista('crear_tabla')
                return
              }
              await crearElemento(clave, nombre, tipo as 'menu' | 'archivo')
              await creados.recargar()
              publicacion.revisar()
            },
            // Ojo del Modo editor: oculta o restaura cualquier botón principal (original o creado)
            onOcultar: async (titulo: string, ocultar: boolean) => {
              await disposicion.ocultar(clave, titulo, ocultar)
              publicacion.revisar()
            },
            onGuardarOrden: async (claves: string[] | null) => {
              await disposicion.guardarOrden(clave, claves)
              publicacion.revisar()
            },
            onGuardarElemento: async (elemento: string, p: Personalizacion, archivo: File | null) => {
              await disposicion.guardarElemento(clave, elemento, p, archivo)
              publicacion.revisar()
            },
          }
        : undefined,
    })

    if (esMatrizRiesgos(vista)) {
      const { titulo, modulo } = MATRICES_RIESGOS[vista]
      return (
        <PanelRegistros
          ruta={rutaDe(vista)}
          key={vista}
          titulo={titulo}
          modulo={conPropias(vista, modulo, 'riesgos')}
          onVolver={ir('riesgos')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    if (esMatrizAspectos(vista)) {
      const { titulo, modulo } = MATRICES_ASPECTOS[vista]
      return (
        <PanelRegistros
          ruta={rutaDe(vista)}
          key={vista}
          titulo={titulo}
          modulo={conPropias(vista, modulo, 'aspectos_ambientales')}
          onVolver={ir('ambiental')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    if (esDocumento(vista)) {
      return (
        <DocumentoArchivo
          key={vista}
          documento={DOCUMENTOS[vista]}
          onVolver={ir(DOCUMENTOS[vista].menu)}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    if (vista === 'crear_tabla' && editable && nuevaTabla) {
      return (
        <DisenadorTabla
          tablas={creados.tablas}
          menu={nuevaTabla.menu}
          nombreInicial={nuevaTabla.nombre}
          onVolver={ir(nuevaTabla.menu as Vista)}
          onCreada={async (id) => {
            // Primero la lista al día: si no, la tabla nueva aún "no existe" y se regresaría a la portada
            await creados.recargar()
            publicacion.revisar()
            setVista(`tabla_${id}`)
          }}
        />
      )
    }

    // Editar la estructura de una matriz original
    if (vista.startsWith('estructura_matriz_') && editable) {
      const matriz = vista.slice('estructura_matriz_'.length) as MatrizEditable
      return (
        <DisenadorTabla
          key={vista}
          tablas={creados.tablas}
          matriz={matriz}
          encabezados={encabezadosDe(MODULO_MATRIZ[matriz])}
          grupos={gruposDe(MODULO_MATRIZ[matriz])}
          originales={creados.matrices.originales[matriz] ?? []}
          propias={creados.matrices.columnas[matriz] ?? []}
          onVolver={ir(MENU_MATRIZ[matriz])}
          onGuardada={async () => {
            await creados.recargar()
            setVista(MENU_MATRIZ[matriz])
          }}
        />
      )
    }

    // Editar la estructura de una tabla creada
    if (vista.startsWith('estructura_') && editable) {
      const t = creados.tablas.find((x) => `estructura_${x.id}` === vista)
      if (!t) return <p className="cargando-pantalla">Cargando…</p>
      return (
        <DisenadorTabla
          key={vista}
          tablas={creados.tablas}
          tabla={t}
          onVolver={ir(`tabla_${t.id}`)}
          onGuardada={async () => {
            await creados.recargar()
            publicacion.revisar()
            setVista(`tabla_${t.id}`)
          }}
        />
      )
    }

    // Información Visual de una tabla creada (todos; el editor ve su borrador)
    if (vista.startsWith('informacion_tabla_')) {
      if (!infoTabla) return <p className="cargando-pantalla">Cargando…</p>
      return (
        <InformacionTabla
          key={vista}
          tabla={infoTabla}
          tablas={creados.tablas}
          publicados={!editable}
          onVolver={ir(`tabla_${infoTabla.id}`)}
        />
      )
    }

    // Criterios de evaluación de una tabla creada (todos; los editores los cambian)
    if (vista.startsWith('evaluacion_tabla_')) {
      if (!criteriosTabla) return <p className="cargando-pantalla">Cargando…</p>
      return (
        <CriteriosTabla
          key={vista}
          tabla={criteriosTabla}
          editable={editable}
          onVolver={ir(`tabla_${criteriosTabla.id}`)}
          onGuardado={async () => {
            await creados.recargar()
            publicacion.revisar()
          }}
        />
      )
    }

    if (esVistaCreada(vista)) {
      const e = elementoDe(vista)
      if (!e) return <p className="cargando-pantalla">Cargando…</p>
      const volver = ir(e.menu as Vista)
      if (e.tipo === 'menu') {
        return <Bienvenida key={vista} {...menu(vista)} titulo={e.nombre} onVolver={volver} />
      }
      if (e.tipo === 'archivo') {
        return (
          <DocumentoArchivo
            key={vista}
            documento={documentoDe(e)}
            onVolver={volver}
            editable={editable}
            onCambio={publicacion.revisar}
          />
        )
      }
      const t = creados.tablas.find((x) => x.id === e.tablaId)
      const modulo = e.tablaId === null ? undefined : modulosTablas.get(e.tablaId)
      if (!t || !modulo) return <p className="cargando-pantalla">Cargando…</p>
      return (
        <PanelRegistros
          ruta={rutaDe(vista)}
          key={vista}
          titulo={t.nombre}
          modulo={modulo}
          onVolver={volver}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    const criterios = criteriosDeVista(vista)
    if (criterios) {
      return (
        <CriteriosEvaluacion
          key={vista}
          definicion={criterios}
          onVolver={ir(MENU_CRITERIOS[criterios.clave])}
          editable={editable}
        />
      )
    }

    // Certificados → norma → idioma (Inglés / Español / Portugués) → su archivo
    const norma = normaDeMenu(vista)
    if (norma) {
      return <Bienvenida key={vista} {...menu(vista)} titulo={NORMAS[norma]} onVolver={ir('certificados')} />
    }

    if (esMatrizOportunidades(vista)) {
      const { titulo, modulo } = MATRICES_OPORTUNIDADES[vista]
      return (
        <PanelRegistros
          ruta={rutaDe(vista)}
          key={vista}
          titulo={`Evaluación de Oportunidades · ${titulo}`}
          modulo={conPropias(vista, modulo, 'oportunidades')}
          onVolver={ir('oportunidades_menu')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    switch (vista) {
      case 'certificados':
        return <Bienvenida key="certificados" {...menu('certificados')} titulo="Certificados" onVolver={ir('inicio')} />
      case 'informacion':
        return <InformacionRiesgos onVolver={ir('riesgos')} publicados={!editable} procesos={procesosVisibles('riesgos')} />
      case 'riesgos':
        return (
          <Bienvenida
            key="riesgos"
            {...menu('riesgos')}
            titulo="Matriz de Riesgos"
            onVolver={ir('inicio')}
            secundarias={[
              { titulo: 'Información Visual', onAbrir: ir('informacion') },
              { titulo: CRITERIOS_EVALUACION, onAbrir: ir('criterios_riesgos') },
              ...(editable
                ? [
                    { titulo: PENDIENTES, onAbrir: ir('pendientes_riesgos') },
                    { titulo: EDITAR_ESTRUCTURA, onAbrir: ir('estructura_matriz_riesgos') },
                  ]
                : []),
            ]}
          />
        )
      case 'ambiental':
        return (
          <Bienvenida
            key="ambiental"
            {...menu('ambiental')}
            titulo="Matriz de Aspectos e Impactos Ambientales"
            onVolver={ir('inicio')}
            secundarias={[
              { titulo: 'Información Visual', onAbrir: ir('informacion_aspectos') },
              { titulo: CRITERIOS_EVALUACION, onAbrir: ir('criterios_aspectos') },
              ...(editable
                ? [{ titulo: EDITAR_ESTRUCTURA, onAbrir: ir('estructura_matriz_aspectos_ambientales') }]
                : []),
            ]}
          />
        )
      case 'informacion_aspectos':
        return <InformacionAspectos onVolver={ir('ambiental')} publicados={!editable} areas={areasVisibles()} />
      case 'oportunidades_menu':
        return (
          <Bienvenida
            key="oportunidades_menu"
            {...menu('oportunidades_menu')}
            titulo="Evaluación de Oportunidades"
            onVolver={ir('inicio')}
            secundarias={[
              { titulo: 'Información Visual', onAbrir: ir('informacion_oportunidades') },
              { titulo: CRITERIOS_EVALUACION, onAbrir: ir('criterios_oportunidades') },
              ...(editable ? [{ titulo: EDITAR_ESTRUCTURA, onAbrir: ir('estructura_matriz_oportunidades') }] : []),
            ]}
          />
        )
      case 'informacion_oportunidades':
        return (
          <InformacionOportunidades
            onVolver={ir('oportunidades_menu')}
            publicados={!editable}
            procesos={procesosVisibles('oportunidades_menu')}
          />
        )
      case 'pendientes_riesgos':
        return editable ? (
          <PendientesProcesos
            procesos={(Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((m) => ({
              proceso: MATRICES_RIESGOS[m].proceso,
              titulo: nombreDe(m, 'riesgos'),
              onAbrir: ir(m),
            }))}
            onVolver={ir('riesgos')}
          />
        ) : null
      case 'respaldo':
        return editable ? <RespaldoExcel tablas={tablasDelSitio()} onVolver={ir('inicio')} /> : null
      case 'actividad':
        return editable ? (
          <ActividadReciente
            destinos={tablasDelSitio().flatMap((t) => (t.destino ? [t.destino] : []))}
            onVolver={ir('inicio')}
          />
        ) : null
      case 'guia':
        return editable ? <GuiaUso onVolver={ir('inicio')} /> : null
      case 'usuarios':
        return admin && editor ? <Usuarios yo={editor} onVolver={ir('inicio')} /> : null
      default:
        return (
          <Bienvenida
            key="inicio"
            {...menu('inicio')}
            titulo="Sistema de Gestión Integral"
            // Debajo de la línea: el respaldo y la actividad reciente (editores) y los usuarios (administradores)
            secundarias={
              editable
                ? [
                    { titulo: RESPALDO, onAbrir: ir('respaldo') },
                    { titulo: ACTIVIDAD, onAbrir: ir('actividad') },
                    { titulo: GUIA, onAbrir: ir('guia') },
                    ...(admin ? [{ titulo: 'Usuarios', onAbrir: ir('usuarios') }] : []),
                  ]
                : undefined
            }
          />
        )
    }
  }

  // Proceso o área cuyos datos se están editando ("Datos del proceso / del área")
  const elementoDatos = editandoDatos === null ? undefined : creados.elementos.find((e) => e.id === editandoDatos)
  const datosEditados = elementoDatos
    ? { e: elementoDatos, datos: creados.datos.get(elementoDatos.id) ?? { procesos: [], actividades: [], procesoRiesgos: null } }
    : null

  if (cargando) return <PantallaCarga />

  return (
    <>
      <EncabezadoSitio migas={migas(vista)} onInicio={ir('inicio')}>
        {editor && (
          <BarraSesion
            editor={editor}
            pendiente={publicacion.pendiente}
            publicando={publicacion.publicando}
            error={publicacion.error}
            onPublicar={publicacion.pedirPublicar}
            onCerrarSesion={cerrarSesion}
          />
        )}
      </EncabezadoSitio>
      <div className="contenido-sitio">
        <Suspense fallback={<p className="cargando-pantalla">Cargando…</p>}>{pantalla()}</Suspense>
      </div>
      <PieSitio editor={editor} onCambio={publicacion.revisar} />
      {creados.error && <AvisoCarga mensaje={creados.error} onReintentar={creados.recargar} />}
      {editor && publicacion.confirmando && (
        <Confirmacion
          titulo="Publicar cambios"
          mensaje="Los cambios que hiciste serán visibles para todos en el modo lectura. ¿Quieres publicarlos?"
          confirmar="Publicar"
          onConfirmar={publicacion.publicar}
          onCancelar={publicacion.cancelarPublicar}
        />
      )}
      {editor && nuevoProceso && (
        <DatosProceso
          tipo={nuevoProceso.tipo}
          nombre={nuevoProceso.nombre}
          matricesRiesgos={riesgosLibres(null)}
          onGuardar={async (datos: Datos) => {
            const id = await crearProceso(nuevoProceso.tipo, nuevoProceso.nombre, datos)
            await creados.recargar()
            publicacion.revisar()
            setNuevoProceso(null)
            setVista(nuevoProceso.tipo === 'proceso' ? vistaProceso(id) : vistaArea(id))
          }}
          onCerrar={() => setNuevoProceso(null)}
        />
      )}
      {editor && datosEditados && (
        <DatosProceso
          tipo={datosEditados.e.tipo as 'proceso' | 'area'}
          nombre={nombreDe(vistaDe(datosEditados.e), datosEditados.e.menu as Vista)}
          inicial={datosEditados.datos}
          matricesRiesgos={riesgosLibres(datosEditados.e.id)}
          onGuardar={async (datos: Datos) => {
            await guardarDatosProceso(datosEditados.e.id, datos)
            await creados.recargar()
            setEditandoDatos(null)
          }}
          onCerrar={() => setEditandoDatos(null)}
        />
      )}
      {acceso && !editor && <InicioSesion onListo={cerrarAcceso} onCerrar={cerrarAcceso} />}
    </>
  )
}

export default App
