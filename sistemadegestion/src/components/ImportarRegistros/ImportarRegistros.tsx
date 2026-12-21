import { useState } from 'react'
import Alerta from '../Alerta/Alerta'
import Icono from '../Icono/Icono'
import Modal from '../Modal/Modal'
import type { CampoImportable } from '../../types/registros'
import { leerArchivo, leerTexto, type Hoja, type Renglones } from '../../utils/leerTabla'
import { normalizar } from '../../utils/textoCelda'
import './ImportarRegistros.css'

type Props<B, I> = {
  // Nombre de la tabla y de cada registro ("desecho")
  tabla: string
  nombre: string
  campos: CampoImportable<B>[]
  vacio: () => B
  faltantes: (b: B) => string[]
  aDatos: (b: B) => I
  crear: (datos: I) => Promise<unknown>
  // Al terminar de agregar (aunque sea una parte): cuántos se agregaron
  onAgregados: (cuantos: number) => void
  onCerrar: () => void
}

type Fila<B> = { numero: number; textos: string[]; borrador: B; errores: string[] }

type Revision<B> = {
  // Hoja del archivo que se usó (solo si el archivo tiene varias)
  hoja: string | null
  // Columna del archivo de cada campo (-1: no viene)
  columnas: number[]
  // Títulos del archivo que no son columnas que se capturan
  sobrantes: string[]
  filas: Fila<B>[]
}

// Más que esto se carga en partes
const MAXIMO = 1000
// Filas que se muestran en la revisión (se revisan todas)
const VISTA = 200

// Fila de títulos: la que más se parece a los títulos de la tabla entre las primeras (el archivo puede traer un
// título y un subtítulo arriba, como los que exporta el sitio)
function filaTitulos<B>(renglones: Renglones, campos: CampoImportable<B>[]) {
  const titulos = new Set(campos.map((c) => normalizar(c.titulo.trim())))
  let fila = -1
  let coincidencias = 0
  renglones.slice(0, 15).forEach((r, i) => {
    const n = r.filter((t) => titulos.has(normalizar(t.trim()))).length
    if (n > coincidencias) {
      fila = i
      coincidencias = n
    }
  })
  return { fila, coincidencias }
}

// De un archivo con varias hojas (p. ej. el respaldo) se usa la que más se parece a esta tabla
// "Se relaciona con:" → "Se relaciona con" (para no escribir "Se relaciona con:: …")
const sinDosPuntos = (t: string) => t.trim().replace(/:$/, '')

function revisar<B>(hojas: Hoja[], p: Pick<Props<B, unknown>, 'campos' | 'vacio' | 'faltantes'>): Revision<B> {
  const candidatas = hojas.map((h) => ({ ...h, ...filaTitulos(h.renglones, p.campos) }))
  const elegida = candidatas.reduce((a, b) => (b.coincidencias > a.coincidencias ? b : a), candidatas[0])
  if (!elegida || elegida.fila < 0)
    throw new Error(
      `no se encontró una fila con los títulos de las columnas (${p.campos.map((c) => c.titulo).join(', ')})`,
    )
  const { renglones, fila: i } = elegida
  const encabezado = renglones[i].map((t) => normalizar(t.trim()))
  const columnas = p.campos.map((c) => encabezado.indexOf(normalizar(c.titulo.trim())))
  const sobrantes = renglones[i].filter((t, j) => t.trim() && !columnas.includes(j)).map((t) => t.trim())
  const filas: Fila<B>[] = []
  renglones.slice(i + 1).forEach((r, k) => {
    if (!r.some((t) => t.trim() && t.trim() !== '—')) return
    const borrador = { ...p.vacio() }
    const errores: string[] = []
    const textos = columnas.map((col) => (col >= 0 ? (r[col] ?? '') : ''))
    p.campos.forEach((c, j) => {
      if (columnas[j] < 0) return
      const v = c.convertir(textos[j])
      if ('error' in v) errores.push(`${sinDosPuntos(c.titulo)}: ${v.error}`)
      else {
        ;(borrador as Record<keyof B, string>)[c.campo] = v.valor
        if (v.ver) textos[j] = v.ver
      }
    })
    const falta = p.faltantes(borrador).filter((f) => !errores.some((e) => e.startsWith(`${sinDosPuntos(f)}:`)))
    if (falta.length) errores.push(`Falta: ${falta.join(', ')}`)
    filas.push({ numero: i + k + 2, textos, borrador, errores })
  })
  if (filas.length > MAXIMO) throw new Error(`el archivo tiene ${filas.length} filas; carga como máximo ${MAXIMO} a la vez`)
  return { hoja: hojas.length > 1 ? elegida.nombre : null, columnas, sobrantes, filas }
}

// «Importar desde Excel» en una tabla creada (solo editores): se elige un archivo (o se pegan las celdas copiadas de
// Excel), se revisa fila por fila qué se va a agregar y qué tiene errores, y se agregan como registros nuevos del
// borrador (se ven en el modo lectura al publicar). No reemplaza ni cambia los registros que ya hay.
function ImportarRegistros<B, I>({
  tabla,
  nombre,
  campos,
  vacio,
  faltantes,
  aDatos,
  crear,
  onAgregados,
  onCerrar,
}: Props<B, I>) {
  const [pegado, setPegado] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revision, setRevision] = useState<Revision<B> | null>(null)
  const [avance, setAvance] = useState<number | null>(null)
  const [final, setFinal] = useState<{ agregados: number; fallo?: { numero: number; mensaje: string } } | null>(null)

  async function cargar(origen: () => Promise<Hoja[]> | Hoja[]) {
    setError(null)
    setLeyendo(true)
    try {
      const r = revisar(await origen(), { campos, vacio, faltantes })
      if (!r.filas.length) throw new Error('debajo de los títulos no hay filas con datos')
      setRevision(r)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLeyendo(false)
    }
  }

  const listas = revision?.filas.filter((f) => !f.errores.length) ?? []
  const conErrores = (revision?.filas.length ?? 0) - listas.length

  async function agregar() {
    let agregados = 0
    try {
      for (const f of listas) {
        setAvance(agregados)
        try {
          await crear(aDatos(f.borrador))
        } catch (e) {
          setFinal({ agregados, fallo: { numero: f.numero, mensaje: (e as Error).message } })
          return
        }
        agregados++
      }
      setFinal({ agregados })
    } finally {
      setAvance(null)
      if (agregados) onAgregados(agregados)
    }
  }

  const plural = (n: number) => (n === 1 ? `1 ${nombre}` : `${n} registros`)
  const usadas = campos.filter((_, j) => revision && revision.columnas[j] >= 0)
  const ausentes = campos.filter((_, j) => revision && revision.columnas[j] < 0)

  return (
    <Modal titulo={`Importar desde Excel · ${tabla}`} onCerrar={() => avance === null && onCerrar()} ancho={960}>
      {final ? (
        <div className="importar-final">
          <p role="status">
            {final.agregados ? `Se agregaron ${plural(final.agregados)}.` : 'No se agregó ningún registro.'}{' '}
            {final.agregados > 0 && 'Quedan en el borrador: se ven en el modo lectura al «Publicar cambios».'}
          </p>
          {final.fallo && (
            <Alerta>
              La fila {final.fallo.numero} del archivo no se pudo agregar — {final.fallo.mensaje}. Esa y las que
              seguían no se agregaron; corrígela y vuelve a importar solo las que faltan.
            </Alerta>
          )}
          <footer className="importar-pie">
            <button type="button" className="importar-principal" onClick={onCerrar} data-autofocus>
              Cerrar
            </button>
          </footer>
        </div>
      ) : !revision ? (
        <div className="importar-elegir">
          <p className="importar-ayuda">
            La primera fila con datos debe tener los títulos de las columnas, escritos igual que en la tabla:{' '}
            <b>{campos.map((c) => c.titulo).join(', ')}</b>. Las columnas calculadas se calculan solas. Cada fila se
            agrega como un registro nuevo; los que ya hay no cambian. Sirve el archivo de «Exportar a Excel» o el del
            respaldo.
          </p>
          <label className="importar-archivo">
            <Icono nombre="subir" />
            <span>{leyendo ? 'Leyendo…' : 'Elegir archivo (.xlsx o .csv)'}</span>
            <input
              type="file"
              accept=".xlsx,.csv,.txt"
              disabled={leyendo}
              onChange={(e) => {
                const archivo = e.target.files?.[0]
                e.target.value = ''
                if (archivo) void cargar(() => leerArchivo(archivo))
              }}
            />
          </label>
          <p className="importar-o">o pega aquí las celdas copiadas de Excel (con la fila de títulos):</p>
          <textarea
            className="importar-pegado"
            rows={6}
            value={pegado}
            onChange={(e) => setPegado(e.target.value)}
            aria-label="Celdas copiadas de Excel"
          />
          {error && <Alerta>No se pudo leer — {error}</Alerta>}
          <footer className="importar-pie">
            <button type="button" className="importar-secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button
              type="button"
              className="importar-principal"
              disabled={!pegado.trim() || leyendo}
              onClick={() => void cargar(() => [{ nombre: 'Lo pegado', renglones: leerTexto(pegado) }])}
            >
              Revisar lo pegado
            </button>
          </footer>
        </div>
      ) : (
        <div className="importar-revision">
          <p className="importar-resumen" role="status">
            {revision.filas.length === 1 ? '1 fila' : `${revision.filas.length} filas`} en{' '}
            {revision.hoja ? <>la hoja «{revision.hoja}» del archivo</> : 'el archivo'}:{' '}
            <b>{listas.length === 1 ? '1 lista' : `${listas.length} listas`} para agregar</b>
            {conErrores > 0 && (
              <>
                {' · '}
                <span className="importar-con-errores">{conErrores} con errores (no se agregan)</span>
              </>
            )}
          </p>
          {ausentes.length > 0 && (
            <p className="importar-nota">
              El archivo no trae: {ausentes.map((c) => c.titulo).join(', ')} (quedan vacías).
            </p>
          )}
          {revision.sobrantes.length > 0 && (
            <p className="importar-nota">
              No se usan: {revision.sobrantes.join(', ')} (no son columnas que se capturan en esta tabla).
            </p>
          )}

          <div className="importar-tabla">
            <table>
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>Revisión</th>
                  {usadas.map((c) => (
                    <th key={String(c.campo)}>{c.titulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {revision.filas.slice(0, VISTA).map((f) => (
                  <tr key={f.numero} className={f.errores.length ? 'con-error' : undefined}>
                    <td className="importar-numero">{f.numero}</td>
                    <td className="importar-estado">
                      {f.errores.length ? (
                        <ul>
                          {f.errores.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      ) : (
                        'Lista'
                      )}
                    </td>
                    {campos.map((c, j) =>
                      revision.columnas[j] < 0 ? null : <td key={String(c.campo)}>{f.textos[j]}</td>,
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {revision.filas.length > VISTA && (
            <p className="importar-nota">
              Se muestran las primeras {VISTA} filas; las {revision.filas.length - VISTA} restantes también se revisaron.
            </p>
          )}

          <footer className="importar-pie">
            <button
              type="button"
              className="importar-secundario"
              disabled={avance !== null}
              onClick={() => {
                setRevision(null)
                setError(null)
              }}
            >
              Elegir otro archivo
            </button>
            <button
              type="button"
              className="importar-principal"
              disabled={!listas.length || avance !== null}
              onClick={() => void agregar()}
            >
              {avance !== null ? `Agregando ${avance + 1} de ${listas.length}…` : `Agregar ${plural(listas.length)}`}
            </button>
          </footer>
        </div>
      )}
    </Modal>
  )
}

export default ImportarRegistros
