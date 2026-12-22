import { useEffect, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import Encabezado from '../Encabezado/Encabezado'
import EditorCalculo from '../EditorCalculo/EditorCalculo'
import EditorOpciones from '../EditorOpciones/EditorOpciones'
import type { FuenteConteo } from '../EditorCalculo/EditorCalculo'
import Icono from '../Icono/Icono'
import VistaPreviaTipo from '../VistaPreviaTipo/VistaPreviaTipo'
import { columnaNueva, columnasDe, conOpciones, disenoDe, opcionNueva, problemaOpciones } from '../../utils/disenoTabla'
import { TIPOS_CONVERTIBLES, convertible, vistaPrevia } from '../../utils/convertirTipo'
import {
  MATRICES_EDITABLES,
  ORIGINALES_CALCULO,
  PREFIJO_GRUPO,
  TIPOS_COLUMNA,
  destinosRelacion,
} from '../../config/tablasPersonalizadas'
import { crearTabla, esperarTabla, modificarColumnasMatriz, modificarTabla, valoresColumna } from '../../services/tablas'
import type {
  ColumnaBorrador,
  ColumnaOriginal,
  ColumnaPersonalizada,
  DisenoTabla,
  MatrizEditable,
  OriginalBorrador,
  TablaPersonalizada,
  TipoColumna,
} from '../../types/tablas'
import { useBloquearNavegacion } from '../../hooks/useBloqueoNavegacion'
import './DisenadorTabla.css'

type Props = {
  // Tablas creadas (destinos posibles de "Relación con…")
  tablas: TablaPersonalizada[]
  onVolver: () => void
} & (
  | {
      // Crear: clave del menú donde irá su botón y el nombre que se escribió en "Crear"
      menu: string
      nombreInicial?: string
      // Con el id de la tabla ya lista para usarse
      onCreada: (id: number) => void | Promise<void>
    }
  | {
      // Editar la estructura de una tabla ya creada
      tabla: TablaPersonalizada
      onGuardada: () => void | Promise<void>
    }
  | {
      // Editar la estructura de una matriz original: sus encabezados (en orden), los cambios guardados sobre
      // ellos y sus columnas propias
      matriz: MatrizEditable
      encabezados: string[]
      // Títulos de grupo originales (en orden), para renombrarlos
      grupos: string[]
      originales: ColumnaOriginal[]
      propias: ColumnaPersonalizada[]
      onGuardada: () => void | Promise<void>
    }
)

const MAXIMO_COLUMNAS = 30

// Ejemplo de lo que se captura en cada tipo (vista previa)
function ejemplo(c: ColumnaBorrador) {
  switch (c.tipo) {
    case 'numero':
      return '0'
    case 'fecha':
      return 'dd/mm/aaaa'
    case 'opciones':
      return c.opciones[0]?.nombre.trim() || 'Opción'
    case 'si_no':
      return 'Sí / No'
    case 'calculada':
      return 'Calculado'
    case 'relacion':
      return 'N. 1 · …'
    default:
      return 'Texto'
  }
}

// Diseñar una tabla: crear una nueva (la base crea la tabla real con su borrador, su copia publicada y sus
// permisos) o editar la estructura de una ya creada (modificar_tabla_personalizada: nombres, obligatorias,
// opciones, orden, archivar, columnas nuevas; el tipo de una columna guardada no cambia).
function DisenadorTabla(props: Props) {
  const enMatriz = 'matriz' in props
  const editando = 'tabla' in props || enMatriz
  const [diseno, setDiseno] = useState<DisenoTabla>(() =>
    'tabla' in props
      ? disenoDe(props.tabla)
      : 'matriz' in props
        ? {
            nombre: '',
            nombreRegistro: '',
            descripcion: '',
            informacionVisual: true,
            columnas: columnasDe(props.propias),
          }
        : {
            nombre: props.nombreInicial ?? '',
            nombreRegistro: '',
            descripcion: '',
            informacionVisual: true,
            columnas: [columnaNueva()],
          },
  )
  // Matriz: columnas originales (encabezado nuevo y si se oculta)
  const [originales, setOriginales] = useState<OriginalBorrador[]>(() =>
    'matriz' in props
      ? props.encabezados.map((clave) => {
          const o = props.originales.find((x) => x.clave === clave)
          return {
            clave,
            titulo: o?.titulo ?? '',
            oculta: o?.oculta ?? false,
            ocultable: MATRICES_EDITABLES[props.matriz].ocultables.includes(clave),
            comentario: o?.comentario ?? false,
          }
        })
      : [],
  )
  // Matriz: sus columnas originales que puede usar una calculada (van antes que todas las propias), con su
  // encabezado como se ve
  const originalesCalculo: ColumnaBorrador[] =
    'matriz' in props
      ? ORIGINALES_CALCULO[props.matriz].map((o) => ({
          clave: `o:${o.campo}`,
          id: null,
          tipoGuardado: null,
          nombre: originales.find((x) => x.clave === o.titulo)?.titulo.trim() || o.titulo,
          tipo: o.salida,
          obligatoria: false,
          opciones: [],
          archivada: false,
          relacion: '',
          calculo: null,
          comentario: false,
        }))
      : []
  // Matriz: títulos de grupo (texto nuevo; '' = el original)
  const [grupos, setGrupos] = useState<{ clave: string; titulo: string }[]>(() =>
    'matriz' in props
      ? props.grupos.map((clave) => ({
          clave,
          titulo: props.originales.find((x) => x.clave === PREFIJO_GRUPO + clave)?.titulo ?? '',
        }))
      : [],
  )
  const cambiarOriginal = (i: number, parte: Partial<OriginalBorrador>) =>
    setOriginales((os) => os.map((o, j) => (j === i ? { ...o, ...parte } : o)))
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  // Mientras se guarda no se sale desde la franja (tampoco con la flecha)
  useBloquearNavegacion(guardando)
  const [error, setError] = useState<string | null>(null)

  const destinos = destinosRelacion(props.tablas)
  // Conteos: tablas con una columna "Relación con…" que apunta a esta (al crear, todavía ninguna)
  const dueno = 'tabla' in props ? `tp_${props.tabla.id}` : 'matriz' in props ? props.matriz : null
  const fuentesConteo: FuenteConteo[] = dueno
    ? props.tablas.flatMap((t) =>
        t.columnas
          .filter((c) => c.tipo === 'relacion' && c.relacion === dueno && !c.archivada)
          .map((c) => ({
            tabla: `tp_${t.id}`,
            columna: `c${c.id}`,
            etiqueta: `«${t.nombre}» (columna «${c.nombre}»)`,
          })),
      )
    : []
  const cambiar = (parte: Partial<DisenoTabla>) => setDiseno((d) => ({ ...d, ...parte }))
  const cambiarColumna = (i: number, parte: Partial<ColumnaBorrador>) =>
    cambiar({ columnas: diseno.columnas.map((c, j) => (j === i ? { ...c, ...parte } : c)) })
  // Pasa la columna de la posición desde a la posición hasta
  const moverA = (desde: number, hasta: number) => {
    if (desde === hasta) return
    const columnas = [...diseno.columnas]
    const [c] = columnas.splice(desde, 1)
    columnas.splice(hasta, 0, c)
    cambiar({ columnas })
  }
  const mover = (i: number, paso: number) => moverA(i, i + paso)

  // Arrastrar para ordenar: solo desde el asa (así se puede seleccionar texto en los campos).
  // agarrada: columna cuya asa se está presionando; arrastrada: la que se mueve; hueco: dónde caería (0…n)
  const [agarrada, setAgarrada] = useState<number | null>(null)
  const [arrastrada, setArrastrada] = useState<number | null>(null)
  const [hueco, setHueco] = useState<number | null>(null)
  const terminarArrastre = () => {
    setAgarrada(null)
    setArrastrada(null)
    setHueco(null)
  }
  const soltar = () => {
    if (arrastrada !== null && hueco !== null) moverA(arrastrada, hueco > arrastrada ? hueco - 1 : hueco)
    terminarArrastre()
  }
  // La línea solo se muestra donde la columna cambiaría de lugar
  const huecoUtil = arrastrada !== null && hueco !== null && hueco !== arrastrada && hueco !== arrastrada + 1
  const activas = diseno.columnas.filter((c) => !c.archivada)
  // Al editar: columnas guardadas que se quitaron (se eliminan solo si nunca tuvieron datos)
  const guardadas = 'tabla' in props ? props.tabla.columnas : 'matriz' in props ? props.propias : []
  const quitadas = guardadas.filter((g) => !diseno.columnas.some((c) => c.id === g.id))

  // ── Cambiar el tipo de una columna guardada: sus valores (borrador y publicado) para la vista previa
  const tablaFisica = 'tabla' in props ? `tp_${props.tabla.id}` : 'matriz' in props ? props.matriz : null
  const [valores, setValores] = useState<Record<number, unknown[] | 'cargando' | { error: string }>>({})
  const cambiadas = diseno.columnas.filter((c) => c.id !== null && c.tipoGuardado !== null && c.tipo !== c.tipoGuardado)
  const porLeer = cambiadas.filter((c) => !(c.id! in valores)).map((c) => c.id!)
  useEffect(() => {
    if (!tablaFisica || !porLeer.length) return
    setValores((v) => ({ ...v, ...Object.fromEntries(porLeer.map((id) => [id, 'cargando' as const])) }))
    for (const id of porLeer) {
      valoresColumna(tablaFisica, `c${id}`)
        .then((lista) => setValores((v) => ({ ...v, [id]: lista })))
        .catch((e: Error) => setValores((v) => ({ ...v, [id]: { error: e.message } })))
    }
    // porLeer cambia solo cuando aparece una columna nueva por leer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablaFisica, porLeer.join()])
  const opcionesDe = (c: ColumnaBorrador) => c.opciones.map((o) => o.nombre.trim()).filter(Boolean)
  // Por qué todavía no se puede guardar el cambio de tipo de una columna; null si se puede
  function problemaTipo(c: ColumnaBorrador) {
    const nombre = c.nombre.trim()
    if (!convertible(c.tipoGuardado!, c.tipo)) return `El tipo de «${nombre}» solo se puede cambiar entre Texto, Número, Fecha, Lista de opciones y Sí / No.`
    const v = valores[c.id!]
    if (v === undefined || v === 'cargando') return `Espera la vista previa de «${nombre}».`
    if (!Array.isArray(v)) return v.error
    const { registrosConError } = vistaPrevia(v, c.tipoGuardado!, c.tipo, opcionesDe(c))
    return registrosConError
      ? `${registrosConError} ${registrosConError === 1 ? 'valor' : 'valores'} de «${nombre}» no se ${registrosConError === 1 ? 'puede' : 'pueden'} convertir: revisa su vista previa.`
      : null
  }

  // Lo mínimo para no mandar algo claramente incompleto; la base valida todo lo demás
  function revisar() {
    if (!enMatriz && !diseno.nombre.trim()) return 'Escribe el nombre de la tabla.'
    if (!enMatriz && !diseno.nombreRegistro.trim()) return 'Escribe cómo se llama cada registro (por ejemplo: desecho).'
    const sinNombre = diseno.columnas.findIndex((c) => !c.nombre.trim())
    if (sinNombre >= 0) return `Escribe el nombre de la columna ${sinNombre + 1}.`
    for (const c of diseno.columnas) {
      const problema = c.tipo === 'opciones' ? problemaOpciones(c) : null
      if (problema) return problema
    }
    const sinCalculo = diseno.columnas.find((c) => c.tipo === 'calculada' && !c.calculo)
    if (sinCalculo) return `Elige qué calcula «${sinCalculo.nombre.trim()}».`
    // Matriz de cruce: los dos ejes elegidos y un valor en cada cruce
    for (const c of diseno.columnas) {
      if (c.tipo !== 'calculada' || c.calculo?.tipo !== 'matriz') continue
      const { eje_y, eje_x, celdas } = c.calculo
      if (!eje_y || !eje_x) return `Elige las filas y las columnas de «${c.nombre.trim()}».`
      const opciones = (clave: string) => diseno.columnas.find((o) => o.clave === clave)?.opciones.length ?? 0
      const cruces = opciones(eje_y) * opciones(eje_x)
      if (Object.values(celdas).filter((v) => v).length < cruces)
        return `Escribe el valor de cada cruce de «${c.nombre.trim()}».`
    }
    for (const c of cambiadas) {
      const problema = problemaTipo(c)
      if (problema) return problema
    }
    const sinDestino = diseno.columnas.find((c) => c.tipo === 'relacion' && !c.relacion)
    if (sinDestino) return `Elige con qué tabla se relaciona «${sinDestino.nombre.trim()}».`
    if (!enMatriz && !activas.length) return 'Deja al menos una columna sin archivar.'
    if (enMatriz) {
      // Una columna propia no puede llamarse como un encabezado de la matriz
      const encabezados = originales.map((o) => (o.titulo.trim() || o.clave).toLowerCase())
      const repetida = diseno.columnas.find((c) => encabezados.includes(c.nombre.trim().toLowerCase()))
      if (repetida) return `Ya hay una columna llamada «${repetida.nombre.trim()}» en la matriz.`
    }
    return null
  }

  function pedirGuardar() {
    const problema = revisar()
    setError(problema)
    if (!problema) setConfirmando(true)
  }

  async function guardar() {
    setConfirmando(false)
    setGuardando(true)
    setError(null)
    try {
      if ('matriz' in props) {
        // Los títulos de grupo van como un encabezado más (clave "grupo:<título original>")
        await modificarColumnasMatriz(
          props.matriz,
          [
            ...originales,
            ...grupos.map((g) => ({
              clave: PREFIJO_GRUPO + g.clave,
              titulo: g.titulo,
              oculta: false,
              ocultable: false,
              comentario: false,
            })),
          ],
          diseno,
        )
        // La API tarda un momento en reconocer columnas nuevas
        await new Promise((r) => setTimeout(r, 1500))
        await props.onGuardada()
      } else if ('tabla' in props) {
        await modificarTabla(props.tabla.id, diseno)
        await esperarTabla(props.tabla.id)
        await props.onGuardada()
      } else {
        const id = await crearTabla(diseno, props.menu)
        await esperarTabla(id)
        await props.onCreada(id)
      }
    } catch (e) {
      setError((e as Error).message)
      setGuardando(false)
    }
  }

  const registro = diseno.nombreRegistro.trim().toLowerCase() || 'registro'

  return (
    <main className="dashboard disenador">
      <Encabezado
        titulo={
          enMatriz
            ? `Editar estructura · ${MATRICES_EDITABLES[props.matriz].nombre}`
            : editando
              ? 'Editar estructura'
              : 'Crear tabla'
        }
        inicio={<BotonIcono icono="atras" titulo="Volver" disabled={guardando} onClick={props.onVolver} />}
      />
      <p className="disenador-intro">
        {enMatriz
          ? 'Cambia el encabezado de las columnas de la matriz, oculta las que no se usan en cálculos y agrega columnas propias (valen para toda la matriz). Las columnas de las que dependen los cálculos no se ocultan.'
          : editando
            ? 'Cambia nombres, obligatorias, opciones y el orden, agrega columnas o archiva las que ya no uses (sus datos se conservan). El tipo de una columna guardada se puede cambiar entre Texto, Número, Fecha, Lista de opciones y Sí / No, con una vista previa de cómo quedarán sus datos.'
            : 'Diseña una tabla nueva para capturar información (por ejemplo, una matriz de desechos). Al crearla, su botón aparece en el menú donde pulsaste “Crear”; se captura igual que las matrices, con borrador y “Publicar cambios”.'}
      </p>

      {enMatriz ? (
        <section className="disenador-tarjeta">
          <h2>Columnas de la matriz</h2>
          <p className="disenador-ayuda">
            Escribe un encabezado nuevo para cambiar el texto (vacío = el original). Las que dicen «Fija» alimentan
            cálculos, la Información Visual o son obligatorias: no se ocultan. «Comentario» agrega el botón «i» para
            comentar el dato al llenar el registro.
          </p>
          <ul className="disenador-originales">
            {originales.map((o, i) => (
              <li key={o.clave} className={o.oculta ? 'oculta' : undefined}>
                <span className="disenador-original-clave">{o.clave}</span>
                <input
                  value={o.titulo}
                  maxLength={80}
                  placeholder={o.clave}
                  aria-label={`Encabezado nuevo de ${o.clave}`}
                  onChange={(e) => cambiarOriginal(i, { titulo: e.target.value })}
                />
                {o.ocultable ? (
                  <label className="disenador-obligatoria">
                    <input
                      type="checkbox"
                      checked={o.oculta}
                      onChange={(e) => cambiarOriginal(i, { oculta: e.target.checked })}
                    />
                    Ocultar
                  </label>
                ) : (
                  <span
                    className="disenador-candado"
                    title="Se usa en cálculos, en la Información Visual o es obligatoria"
                  >
                    Fija
                  </span>
                )}
                {o.clave === 'N.' ? (
                  <span />
                ) : (
                  <label className="disenador-obligatoria" title="Permitir comentario: botón «i» al llenar el registro">
                    <input
                      type="checkbox"
                      checked={o.comentario}
                      onChange={(e) => cambiarOriginal(i, { comentario: e.target.checked })}
                    />
                    Comentario
                  </label>
                )}
              </li>
            ))}
          </ul>
          {grupos.length > 0 && (
            <>
              <h3 className="disenador-subtitulo">Títulos de grupo</h3>
              <p className="disenador-ayuda">
                Los títulos que agrupan columnas en el encabezado de la tabla (vacío = el original). «
                {grupos.at(-1)!.clave}» agrupa las columnas propias.
              </p>
              <ul className="disenador-originales disenador-grupos">
                {grupos.map((g, i) => (
                  <li key={g.clave}>
                    <span className="disenador-original-clave">{g.clave}</span>
                    <input
                      value={g.titulo}
                      maxLength={80}
                      placeholder={g.clave}
                      aria-label={`Título nuevo del grupo ${g.clave}`}
                      onChange={(e) =>
                        setGrupos((gs) => gs.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))
                      }
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      ) : (
        <section className="disenador-tarjeta">
          <h2>Datos de la tabla</h2>
          <div className="disenador-campos">
            <label>
              <span>Nombre de la tabla</span>
              <input
                value={diseno.nombre}
                maxLength={80}
                placeholder="Matriz de X"
                onChange={(e) => cambiar({ nombre: e.target.value })}
              />
              <small>Es el texto de su botón.</small>
            </label>
            <label>
              <span>Cada registro se llama</span>
              <input
                value={diseno.nombreRegistro}
                maxLength={40}
                placeholder="registro"
                onChange={(e) => cambiar({ nombreRegistro: e.target.value })}
              />
              <small>En singular: el botón dirá “Agregar {registro}”.</small>
            </label>
            <label className="ancho">
              <span>Descripción (opcional)</span>
              <textarea
                value={diseno.descripcion}
                maxLength={500}
                rows={2}
                placeholder="Para qué sirve la tabla; se muestra arriba de ella"
                onChange={(e) => cambiar({ descripcion: e.target.value })}
              />
            </label>
            <label className="ancho disenador-opcion">
              <input
                type="checkbox"
                checked={diseno.informacionVisual}
                onChange={(e) => cambiar({ informacionVisual: e.target.checked })}
              />
              <span>Mostrar Información Visual</span>
              <small>
                Si la desmarcas, la tabla no tendrá el botón “Información Visual” (sus datos no se pierden).
              </small>
            </label>
          </div>
        </section>
      )}

      <section className="disenador-tarjeta">
        <h2>{enMatriz ? 'Columnas propias' : 'Columnas'}</h2>
        <p className="disenador-ayuda">
          {enMatriz
            ? 'Se agregan al final de la matriz, en todos sus procesos o áreas, en este orden.'
            : 'En el orden en que se verán. El número de registro (N.) se agrega solo.'}
        </p>
        {/* Se suelta en toda la lista (también en el espacio entre columnas), donde marca la línea */}
        <ol
          className="disenador-columnas"
          onDragOver={(e) => {
            if (arrastrada !== null) e.preventDefault()
          }}
          onDrop={(e) => {
            e.preventDefault()
            soltar()
          }}
        >
          {diseno.columnas.map((c, i) => {
            const nombre = c.nombre.trim() || `columna ${i + 1}`
            const guardada = c.id !== null
            return (
              <li
                key={c.clave}
                className={
                  [
                    c.archivada && 'archivada',
                    arrastrada === i && 'arrastrando',
                    huecoUtil && hueco === i && 'soltar-antes',
                    huecoUtil && hueco === i + 1 && i === diseno.columnas.length - 1 && 'soltar-despues',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                draggable={agarrada === i}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', nombre)
                  setArrastrada(i)
                }}
                onDragOver={(e) => {
                  if (arrastrada === null) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  const caja = e.currentTarget.getBoundingClientRect()
                  setHueco(e.clientY < caja.top + caja.height / 2 ? i : i + 1)
                }}
                onDragEnd={terminarArrastre}
              >
                <span
                  className="disenador-asa"
                  title="Arrastra para cambiar el orden"
                  aria-hidden="true"
                  onPointerDown={() => setAgarrada(i)}
                  onPointerUp={() => setAgarrada(null)}
                >
                  <Icono nombre="arrastrar" />
                </span>
                <span className="disenador-numero">{i + 1}</span>
                <div className="disenador-columna">
                  <div className="disenador-fila">
                    <input
                      className="disenador-nombre"
                      value={c.nombre}
                      maxLength={60}
                      placeholder="Nombre de la columna"
                      aria-label={`Nombre de la columna ${i + 1}`}
                      onChange={(e) => cambiarColumna(i, { nombre: e.target.value })}
                    />
                    <select
                      value={c.tipo}
                      aria-label={`Tipo de ${nombre}`}
                      disabled={guardada && !TIPOS_CONVERTIBLES.includes(c.tipoGuardado!)}
                      title={
                        guardada
                          ? TIPOS_CONVERTIBLES.includes(c.tipoGuardado!)
                            ? 'Se puede cambiar entre Texto, Número, Fecha, Lista de opciones y Sí / No (con vista previa)'
                            : 'El tipo de esta columna no se cambia'
                          : undefined
                      }
                      onChange={(e) => {
                        const tipo = e.target.value as TipoColumna
                        // Una calculada no se captura: no puede ser obligatoria
                        cambiarColumna(i, {
                          tipo,
                          calculo: null,
                          obligatoria: tipo === 'calculada' ? false : c.obligatoria,
                        })
                      }}
                    >
                      {TIPOS_COLUMNA.map((t) => (
                        <option
                          key={t.tipo}
                          value={t.tipo}
                          disabled={guardada && t.tipo !== c.tipoGuardado && !convertible(c.tipoGuardado!, t.tipo)}
                        >
                          {t.nombre}
                        </option>
                      ))}
                    </select>
                    <label className="disenador-obligatoria">
                      <input
                        type="checkbox"
                        checked={c.obligatoria}
                        disabled={c.archivada || c.tipo === 'calculada'}
                        onChange={(e) => cambiarColumna(i, { obligatoria: e.target.checked })}
                      />
                      Obligatoria
                    </label>
                    <label className="disenador-obligatoria" title="Permitir comentario: botón «i» al llenar el registro">
                      <input
                        type="checkbox"
                        checked={c.comentario}
                        disabled={c.archivada}
                        onChange={(e) => cambiarColumna(i, { comentario: e.target.checked })}
                      />
                      Permitir comentario
                    </label>
                    <span className="disenador-botones">
                      <button
                        type="button"
                        title={`Subir ${nombre}`}
                        aria-label={`Subir ${nombre}`}
                        disabled={i === 0}
                        onClick={() => mover(i, -1)}
                      >
                        <Icono nombre="arriba" />
                      </button>
                      <button
                        type="button"
                        className="abajo"
                        title={`Bajar ${nombre}`}
                        aria-label={`Bajar ${nombre}`}
                        disabled={i === diseno.columnas.length - 1}
                        onClick={() => mover(i, 1)}
                      >
                        <Icono nombre="arriba" />
                      </button>
                      {guardada && (
                        <button
                          type="button"
                          className="archivar"
                          title={
                            c.archivada
                              ? `Desarchivar ${nombre}`
                              : `Archivar ${nombre} (deja de verse; sus datos se conservan)`
                          }
                          aria-label={c.archivada ? `Desarchivar ${nombre}` : `Archivar ${nombre}`}
                          onClick={() => cambiarColumna(i, { archivada: !c.archivada })}
                        >
                          {c.archivada ? 'Desarchivar' : 'Archivar'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="quitar"
                        title={guardada ? `Eliminar ${nombre} (solo si nunca tuvo datos)` : `Quitar ${nombre}`}
                        aria-label={guardada ? `Eliminar ${nombre}` : `Quitar ${nombre}`}
                        disabled={!enMatriz && diseno.columnas.length === 1}
                        onClick={() => cambiar({ columnas: diseno.columnas.filter((_, j) => j !== i) })}
                      >
                        <Icono nombre="borrar" />
                      </button>
                    </span>
                  </div>
                  <small className="disenador-tipo">
                    {c.archivada
                      ? 'Archivada: no se muestra ni se exige; sus datos se conservan.'
                      : TIPOS_COLUMNA.find((t) => t.tipo === c.tipo)?.ayuda}
                  </small>
                  {guardada && c.tipoGuardado && c.tipo !== c.tipoGuardado && (
                    <VistaPreviaTipo
                      nombre={nombre}
                      de={c.tipoGuardado}
                      a={c.tipo}
                      valores={valores[c.id!] ?? 'cargando'}
                      opciones={opcionesDe(c)}
                      onAgregarOpciones={(faltantes) =>
                        cambiar({
                          columnas: conOpciones(diseno.columnas, c.clave, [
                            ...c.opciones.filter((o) => o.nombre.trim()),
                            ...faltantes.map((f) => opcionNueva(f)),
                          ]),
                        })
                      }
                    />
                  )}
                  {c.tipo === 'opciones' && (
                    <EditorOpciones
                      nombre={nombre}
                      opciones={c.opciones}
                      onCambio={(opciones) => cambiar({ columnas: conOpciones(diseno.columnas, c.clave, opciones) })}
                    />
                  )}
                  {c.tipo === 'relacion' && (
                    <select
                      className="disenador-destino"
                      value={c.relacion}
                      disabled={guardada}
                      aria-label={`Con qué tabla se relaciona ${nombre}`}
                      onChange={(e) => cambiarColumna(i, { relacion: e.target.value })}
                    >
                      <option value="">Elige con qué tabla se relaciona…</option>
                      {destinos.map((d) => (
                        <option key={d.valor} value={d.valor}>
                          {d.etiqueta}
                        </option>
                      ))}
                    </select>
                  )}
                  {c.tipo === 'calculada' && (
                    <EditorCalculo
                      nombre={nombre}
                      calculo={c.calculo}
                      anteriores={[...originalesCalculo, ...diseno.columnas.slice(0, i)]}
                      conteos={fuentesConteo}
                      onCambio={(calculo) => cambiarColumna(i, { calculo })}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        {diseno.columnas.length < MAXIMO_COLUMNAS && (
          <button
            type="button"
            className="disenador-agregar"
            onClick={() => cambiar({ columnas: [...diseno.columnas, columnaNueva()] })}
          >
            <Icono nombre="mas" />
            Agregar columna
          </button>
        )}
      </section>

      <section className="disenador-tarjeta">
        <h2>Vista previa</h2>
        <p className="disenador-ayuda">Así se verá la tabla (las archivadas no aparecen).</p>
        <div className="disenador-previa">
          <table>
            <thead>
              <tr>
                {enMatriz ? (
                  originales.filter((o) => !o.oculta).map((o) => <th key={o.clave}>{o.titulo.trim() || o.clave}</th>)
                ) : (
                  <th>N.</th>
                )}
                {activas.map((c) => (
                  <th key={c.clave}>{c.nombre.trim() || 'Columna'}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {enMatriz ? originales.filter((o) => !o.oculta).map((o) => <td key={o.clave}>…</td>) : <td>1</td>}
                {activas.map((c) => (
                  <td key={c.clave}>{ejemplo(c)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {error && <Alerta>{error}</Alerta>}
      <div className="disenador-acciones">
        <button type="button" className="disenador-boton" disabled={guardando} onClick={props.onVolver}>
          Cancelar
        </button>
        <button type="button" className="disenador-boton principal" disabled={guardando} onClick={pedirGuardar}>
          <Icono nombre="guardar" />
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear tabla'}
        </button>
      </div>

      {confirmando && (
        <Confirmacion
          titulo={editando ? 'Guardar estructura' : 'Crear tabla'}
          mensaje={
            editando ? (
              <>
                <p>
                  Se guardará la nueva estructura de «
                  {enMatriz ? MATRICES_EDITABLES[props.matriz].nombre : diseno.nombre.trim()}».
                </p>
                <ul>
                  <li>Se aplica de inmediato (es la forma de la tabla, no sus datos).</li>
                  {quitadas.length > 0 && (
                    <li>
                      Se eliminarán {quitadas.map((q) => `«${q.nombre}»`).join(', ')}: solo si nunca tuvieron datos (si
                      los tienen, archívalas).
                    </li>
                  )}
                  {cambiadas.length > 0 && (
                    <li>
                      Cambia el tipo de {cambiadas.map((c) => `«${c.nombre.trim()}»`).join(', ')}: sus valores se convierten
                      como en la vista previa, en el borrador y en lo publicado.
                    </li>
                  )}
                  <li>No se puede hacer obligatoria una columna con registros vacíos ni quitar una opción en uso.</li>
                </ul>
              </>
            ) : (
              <>
                <p>
                  Se creará «{diseno.nombre.trim()}» con {diseno.columnas.length}{' '}
                  {diseno.columnas.length === 1 ? 'columna' : 'columnas'}.
                </p>
                <ul>
                  <li>Su botón aparece ya para los editores; los visitantes la verán al publicar.</li>
                  <li>Después puedes cambiar su estructura con “Editar estructura”.</li>
                  <li>Mientras no tenga registros, se puede eliminar.</li>
                </ul>
              </>
            )
          }
          confirmar={editando ? 'Guardar' : 'Crear tabla'}
          onConfirmar={guardar}
          onCancelar={() => setConfirmando(false)}
        />
      )}
    </main>
  )
}

export default DisenadorTabla
