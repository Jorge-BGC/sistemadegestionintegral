import type { CSSProperties } from 'react'
import { PALETA_NIVELES } from '../../config/criterios'
import { nivelDe } from '../../utils/calculos'
import type { Calculo, CalculoMatriz, ColumnaBorrador, NivelCruce, Operando, TipoCalculo } from '../../types/tablas'
import './EditorCalculo.css'

// Una tabla con una columna "Relación con…" que apunta a esta (para los conteos)
export type FuenteConteo = { tabla: string; columna: string; etiqueta: string }

type Props = {
  nombre: string
  calculo: Calculo | null
  // Las columnas que están antes (una calculada solo usa columnas anteriores)
  anteriores: ColumnaBorrador[]
  conteos: FuenteConteo[]
  onCambio: (calculo: Calculo | null) => void
}

const TIPOS: { tipo: TipoCalculo; nombre: string }[] = [
  { tipo: 'operacion', nombre: 'Operación entre números' },
  { tipo: 'fecha_mas', nombre: 'Una fecha más un tiempo' },
  { tipo: 'dias_entre', nombre: 'Días entre dos fechas' },
  { tipo: 'condicion', nombre: 'Condición (si… entonces…)' },
  { tipo: 'conteo', nombre: 'Cuántos registros relacionados tiene' },
  { tipo: 'matriz', nombre: 'Matriz de cruce (nivel con color)' },
]

// Qué da cada columna: número, fecha, texto, lista o nivel (las calculadas, según lo que calculan)
function salidaDe(c: ColumnaBorrador) {
  if (c.tipo === 'numero') return 'numero'
  if (c.tipo === 'fecha') return 'fecha'
  if (c.tipo !== 'calculada') return c.tipo
  switch (c.calculo?.tipo) {
    case 'operacion':
    case 'dias_entre':
    case 'conteo':
      return 'numero'
    case 'fecha_mas':
      return 'fecha'
    case 'condicion':
      return 'texto'
    default:
      return 'nivel'
  }
}

const nombreDe = (c: ColumnaBorrador, i: number) => c.nombre.trim() || `Columna ${i + 1}`

// Un cruce vale de 1 a VALOR_MAXIMO_CRUCE (un peso: los valores pueden repetirse y pasar de filas × columnas)
const VALOR_MAXIMO_CRUCE = 999

// Los niveles no dependen de lo escrito en la matriz: se pueden definir antes. El último va "en adelante"
// (hasta VALOR_MAXIMO_CRUCE), así cualquier valor cae en algún nivel.
function ajustarMatriz(c: CalculoMatriz): Calculo {
  return {
    ...c,
    niveles: c.niveles.map((n, i) => (i === c.niveles.length - 1 ? { ...n, max: VALOR_MAXIMO_CRUCE } : n)),
  }
}

// Valor más alto escrito en la matriz (o filas × columnas si no hay más): sugerencia al agregar un nivel
const mayorCruce = (porCruce: number, celdas: Record<string, number>) =>
  Math.max(porCruce, ...Object.values(celdas).filter((v) => Number.isFinite(v)))

// Qué calcula una columna calculada: un tipo de una lista fija y sus datos (sin fórmulas libres)
function EditorCalculo({ nombre, calculo, anteriores, conteos, onCambio }: Props) {
  const de = (salidas: string[]) =>
    anteriores.map((c, i) => ({ c, i })).filter(({ c }) => !c.archivada && salidas.includes(salidaDe(c)))
  const numericas = de(['numero'])
  const fechas = de(['fecha'])
  const condicionables = de(['numero', 'texto', 'opciones', 'si_no'])
  const listas = de(['opciones'])

  const cambiar = (c: Calculo) => onCambio(c.tipo === 'matriz' ? ajustarMatriz(c) : c)

  function elegirTipo(tipo: TipoCalculo | '') {
    if (!tipo) return onCambio(null)
    switch (tipo) {
      case 'operacion':
        return cambiar({ tipo, op: '*', a: { ref: numericas[0]?.c.clave ?? '' }, b: { numero: 1 } })
      case 'fecha_mas':
        return cambiar({ tipo, ref: fechas[0]?.c.clave ?? '', cantidad: 12, unidad: 'meses' })
      case 'dias_entre':
        return cambiar({ tipo, desde: 'hoy', hasta: fechas[0]?.c.clave ?? '' })
      case 'condicion':
        return cambiar({ tipo, ref: condicionables[0]?.c.clave ?? '', comparador: '=', valor: '', si: '', si_no: '' })
      case 'conteo':
        return cambiar({ tipo, tabla: conteos[0]?.tabla ?? '', columna: conteos[0]?.columna ?? '' })
      case 'matriz':
        return cambiar({
          tipo,
          eje_y: listas[0]?.c.clave ?? '',
          eje_x: listas[1]?.c.clave ?? '',
          celdas: {},
          niveles: [
            { nombre: 'Alto', max: 1, color: '#ff0000' },
            { nombre: 'Bajo', max: 2, color: '#b7f7b7' },
          ],
        })
    }
  }

  const selector = (
    valor: string,
    opciones: { c: ColumnaBorrador; i: number }[],
    alCambiar: (v: string) => void,
    etiqueta: string,
    extra?: { valor: string; texto: string },
  ) => (
    <select value={valor} aria-label={etiqueta} onChange={(e) => alCambiar(e.target.value)}>
      <option value="">Elige…</option>
      {extra && <option value={extra.valor}>{extra.texto}</option>}
      {opciones.map(({ c, i }) => (
        <option key={c.clave} value={c.clave}>
          {nombreDe(c, i)}
        </option>
      ))}
    </select>
  )

  const operando = (o: Operando, alCambiar: (o: Operando) => void, etiqueta: string) => (
    <span className="editor-calculo-operando">
      <select
        value={'ref' in o ? o.ref : '#'}
        aria-label={etiqueta}
        onChange={(e) => alCambiar(e.target.value === '#' ? { numero: 0 } : { ref: e.target.value })}
      >
        <option value="">Elige…</option>
        {numericas.map(({ c, i }) => (
          <option key={c.clave} value={c.clave}>
            {nombreDe(c, i)}
          </option>
        ))}
        <option value="#">Un número fijo</option>
      </select>
      {'numero' in o && (
        <input
          type="number"
          step="any"
          value={o.numero}
          aria-label={`${etiqueta}: número`}
          onChange={(e) => alCambiar({ numero: Number(e.target.value) })}
        />
      )}
    </span>
  )

  let detalle = null
  if (calculo?.tipo === 'operacion') {
    detalle = (
      <div className="editor-calculo-fila">
        {operando(calculo.a, (a) => cambiar({ ...calculo, a }), `Primer valor de ${nombre}`)}
        <select
          value={calculo.op}
          aria-label={`Operación de ${nombre}`}
          onChange={(e) => cambiar({ ...calculo, op: e.target.value as '+' | '-' | '*' | '/' })}
        >
          <option value="+">+ más</option>
          <option value="-">− menos</option>
          <option value="*">× por</option>
          <option value="/">÷ entre</option>
        </select>
        {operando(calculo.b, (b) => cambiar({ ...calculo, b }), `Segundo valor de ${nombre}`)}
      </div>
    )
  } else if (calculo?.tipo === 'fecha_mas') {
    detalle = (
      <div className="editor-calculo-fila">
        {selector(calculo.ref, fechas, (ref) => cambiar({ ...calculo, ref }), `Fecha de ${nombre}`)}
        <span>más</span>
        <input
          type="number"
          min={0}
          max={1200}
          step={1}
          value={calculo.cantidad}
          aria-label={`Cantidad de ${nombre}`}
          onChange={(e) => cambiar({ ...calculo, cantidad: Number(e.target.value) })}
        />
        <select
          value={calculo.unidad}
          aria-label={`Unidad de ${nombre}`}
          onChange={(e) => cambiar({ ...calculo, unidad: e.target.value as 'dias' | 'meses' | 'anios' })}
        >
          <option value="dias">días</option>
          <option value="meses">meses</option>
          <option value="anios">años</option>
        </select>
      </div>
    )
  } else if (calculo?.tipo === 'dias_entre') {
    detalle = (
      <div className="editor-calculo-fila">
        <span>De</span>
        {selector(calculo.desde, fechas, (desde) => cambiar({ ...calculo, desde }), `Fecha inicial de ${nombre}`, {
          valor: 'hoy',
          texto: 'Hoy',
        })}
        <span>a</span>
        {selector(calculo.hasta, fechas, (hasta) => cambiar({ ...calculo, hasta }), `Fecha final de ${nombre}`, {
          valor: 'hoy',
          texto: 'Hoy',
        })}
        <small>Negativo si la segunda fecha ya pasó.</small>
      </div>
    )
  } else if (calculo?.tipo === 'condicion') {
    const elegida = anteriores.find((c) => c.clave === calculo.ref)
    const esNumero = elegida ? salidaDe(elegida) === 'numero' : false
    detalle = (
      <div className="editor-calculo-columna">
        <div className="editor-calculo-fila">
          <span>Si</span>
          {selector(
            calculo.ref,
            condicionables,
            (ref) => cambiar({ ...calculo, ref }),
            `Columna de la condición de ${nombre}`,
          )}
          <select
            value={calculo.comparador}
            aria-label={`Comparación de ${nombre}`}
            onChange={(e) => cambiar({ ...calculo, comparador: e.target.value as typeof calculo.comparador })}
          >
            <option value="=">es igual a</option>
            <option value="<>">es distinto de</option>
            {esNumero && (
              <>
                <option value="<">es menor que</option>
                <option value="<=">es menor o igual a</option>
                <option value=">">es mayor que</option>
                <option value=">=">es mayor o igual a</option>
              </>
            )}
          </select>
          <input
            value={calculo.valor}
            maxLength={80}
            placeholder={esNumero ? '0' : 'valor'}
            aria-label={`Valor de la condición de ${nombre}`}
            onChange={(e) => cambiar({ ...calculo, valor: e.target.value })}
          />
        </div>
        <div className="editor-calculo-fila">
          <span>entonces mostrar</span>
          <input
            value={calculo.si}
            maxLength={80}
            placeholder="Vencido"
            aria-label={`Texto si se cumple, de ${nombre}`}
            onChange={(e) => cambiar({ ...calculo, si: e.target.value })}
          />
          <span>y si no</span>
          <input
            value={calculo.si_no}
            maxLength={80}
            placeholder="Vigente"
            aria-label={`Texto si no se cumple, de ${nombre}`}
            onChange={(e) => cambiar({ ...calculo, si_no: e.target.value })}
          />
        </div>
      </div>
    )
  } else if (calculo?.tipo === 'conteo') {
    detalle = conteos.length ? (
      <div className="editor-calculo-fila">
        <span>Registros de</span>
        <select
          value={`${calculo.tabla}|${calculo.columna}`}
          aria-label={`Tabla del conteo de ${nombre}`}
          onChange={(e) => {
            const [tabla, columna] = e.target.value.split('|')
            cambiar({ ...calculo, tabla, columna })
          }}
        >
          {conteos.map((f) => (
            <option key={`${f.tabla}|${f.columna}`} value={`${f.tabla}|${f.columna}`}>
              {f.etiqueta}
            </option>
          ))}
        </select>
        <span>que apuntan a cada registro</span>
      </div>
    ) : (
      <p className="editor-calculo-aviso">
        Ninguna tabla tiene una columna “Relación con…” que apunte a esta. Créala primero en la otra tabla.
      </p>
    )
  } else if (calculo?.tipo === 'matriz') {
    detalle = <EditorCruce nombre={nombre} calculo={calculo} listas={listas} onCambio={cambiar} />
  }

  return (
    <div className="editor-calculo">
      <label className="editor-calculo-fila">
        <span>Calcula:</span>
        <select
          value={calculo?.tipo ?? ''}
          aria-label={`Qué calcula ${nombre}`}
          onChange={(e) => elegirTipo(e.target.value as TipoCalculo | '')}
        >
          <option value="">Elige qué calcula…</option>
          {TIPOS.map((t) => (
            <option key={t.tipo} value={t.tipo}>
              {t.nombre}
            </option>
          ))}
        </select>
      </label>
      {detalle}
    </div>
  )
}

type PropsCruce = {
  nombre: string
  calculo: CalculoMatriz
  listas: { c: ColumnaBorrador; i: number }[]
  onCambio: (c: Calculo) => void
}

// Matriz de cruce: dos columnas de lista (filas y columnas), el valor de cada cruce y los niveles con color
function EditorCruce({ nombre, calculo, listas, onCambio }: PropsCruce) {
  const y = listas.find((l) => l.c.clave === calculo.eje_y)?.c
  const x = listas.find((l) => l.c.clave === calculo.eje_x)?.c
  const opcionesDe = (c?: ColumnaBorrador) =>
    c?.opciones.map((o, i) => ({ id: o.id, texto: o.nombre.trim() || `Opción ${i + 1}` })) ?? []
  const filas = opcionesDe(y)
  const columnas = opcionesDe(x)
  const porCruce = filas.length * columnas.length
  const mayor = mayorCruce(porCruce, calculo.celdas)
  const niveles = calculo.niveles
  const desde = (i: number) => (i === 0 ? 1 : niveles[i - 1].max + 1)
  const cambiarNivel = (i: number, parte: Partial<NivelCruce>) =>
    onCambio({ ...calculo, niveles: niveles.map((n, j) => (j === i ? { ...n, ...parte } : n)) })

  if (listas.length < 2) {
    return (
      <p className="editor-calculo-aviso">
        Se necesitan dos columnas de “Lista de opciones” antes de esta (sus opciones son los niveles de cada eje).
      </p>
    )
  }

  return (
    <div className="editor-calculo-columna">
      <div className="editor-calculo-fila">
        <span>Filas:</span>
        <select
          value={calculo.eje_y}
          aria-label={`Filas de ${nombre}`}
          onChange={(e) => onCambio({ ...calculo, eje_y: e.target.value, celdas: {} })}
        >
          <option value="">Elige…</option>
          {listas.map(({ c, i }) => (
            <option key={c.clave} value={c.clave}>
              {nombreDe(c, i)}
            </option>
          ))}
        </select>
        <span>Columnas:</span>
        <select
          value={calculo.eje_x}
          aria-label={`Columnas de ${nombre}`}
          onChange={(e) => onCambio({ ...calculo, eje_x: e.target.value, celdas: {} })}
        >
          <option value="">Elige…</option>
          {listas.map(({ c, i }) => (
            <option key={c.clave} value={c.clave}>
              {nombreDe(c, i)}
            </option>
          ))}
        </select>
      </div>
      {porCruce > 0 && (
        <>
          <small>
            Valor (peso) de cada cruce, de 1 a {VALOR_MAXIMO_CRUCE}; puede repetirse (el color es el nivel en que cae).
          </small>
          {/* Igual que el mapa de calor de la Información Visual: la última opción de las filas arriba y las columnas abajo */}
          <div className="editor-calculo-cruce">
            <span className="editor-calculo-eje-y">{y?.nombre}</span>
            <table>
              <tbody>
                {filas
                  .map((f, i) => ({ f, i }))
                  .reverse()
                  .map(({ f, i }) => (
                    <tr key={f.id}>
                      <th scope="row">{f.texto}</th>
                      {columnas.map((o, j) => {
                        const clave = `${i + 1}-${j + 1}`
                        const v = calculo.celdas[clave]
                        const nivel = v ? nivelDe(niveles, v) : null
                        return (
                          <td
                            key={o.id}
                            style={nivel ? ({ '--celda': nivel.color } as CSSProperties) : undefined}
                            className={v ? undefined : 'falta'}
                          >
                            <input
                              type="number"
                              min={1}
                              max={VALOR_MAXIMO_CRUCE}
                              step={1}
                              value={v ?? ''}
                              aria-label={`${f.texto} × ${o.texto}`}
                              onChange={(e) => {
                                const celdas = { ...calculo.celdas }
                                if (e.target.value === '') delete celdas[clave]
                                else celdas[clave] = Number(e.target.value)
                                onCambio({ ...calculo, celdas })
                              }}
                            />
                          </td>
                        )
                      })}
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr>
                  <th />
                  {columnas.map((o) => (
                    <th key={o.id} scope="col">
                      {o.texto}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th />
                  <th colSpan={columnas.length} className="editor-calculo-eje-x">
                    {x?.nombre}
                  </th>
                </tr>
              </tfoot>
            </table>
          </div>
          <small>Niveles (el primero empieza en 1; el último sigue en adelante, hasta {VALOR_MAXIMO_CRUCE}):</small>
          <ol className="editor-calculo-niveles">
            {niveles.map((n, i) => {
              const ultimo = i === niveles.length - 1
              return (
                <li key={i}>
                  <span className="editor-calculo-muestra" style={{ background: n.color }} />
                  <input
                    value={n.nombre}
                    maxLength={40}
                    placeholder="Nombre del nivel"
                    aria-label={`Nombre del nivel ${i + 1} de ${nombre}`}
                    onChange={(e) => cambiarNivel(i, { nombre: e.target.value })}
                  />
                  <span>
                    del {desde(i)}{' '}
                    {ultimo ? (
                      'en adelante'
                    ) : (
                      <>
                        al{' '}
                        <input
                          type="number"
                          min={desde(i)}
                          max={VALOR_MAXIMO_CRUCE - 1}
                          step={1}
                          value={n.max}
                          aria-label={`Dónde termina el nivel ${i + 1} de ${nombre}`}
                          onChange={(e) => cambiarNivel(i, { max: Number(e.target.value) })}
                        />
                      </>
                    )}
                  </span>
                  <span className="editor-calculo-paleta" role="radiogroup" aria-label={`Color del nivel ${i + 1}`}>
                    {PALETA_NIVELES.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        role="radio"
                        aria-checked={n.color === c.color}
                        title={c.nombre}
                        aria-label={c.nombre}
                        style={{ background: c.color }}
                        onClick={() => cambiarNivel(i, { color: c.color })}
                      />
                    ))}
                  </span>
                  {niveles.length > 2 && (
                    <button
                      type="button"
                      className="editor-calculo-quitar"
                      onClick={() => onCambio({ ...calculo, niveles: niveles.filter((_, j) => j !== i) })}
                    >
                      Quitar
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
          {niveles.length < 10 && (
            <button
              type="button"
              className="editor-calculo-agregar"
              onClick={() =>
                onCambio({
                  ...calculo,
                  niveles: [
                    ...niveles.map((n, i) =>
                      i === niveles.length - 1
                        ? { ...n, max: Math.min(VALOR_MAXIMO_CRUCE - 1, Math.max(desde(i), mayor)) }
                        : n,
                    ),
                    { nombre: '', max: VALOR_MAXIMO_CRUCE, color: '#d9d9d9' },
                  ],
                })
              }
            >
              Agregar nivel
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default EditorCalculo
