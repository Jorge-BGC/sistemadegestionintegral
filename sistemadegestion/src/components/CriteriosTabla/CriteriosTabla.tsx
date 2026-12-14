import { useEffect, useMemo, useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import EditorEscala from '../EditorEscala/EditorEscala'
import EditorMatriz from '../EditorMatriz/EditorMatriz'
import EditorNiveles from '../EditorNiveles/EditorNiveles'
import Encabezado from '../Encabezado/Encabezado'
import HistorialCriterios from '../HistorialCriterios/HistorialCriterios'
import Icono from '../Icono/Icono'
import SeccionCriterio from '../SeccionCriterio/SeccionCriterio'
import { leerHistorialCriterios } from '../../services/criterios'
import { listarTablas, modificarTabla } from '../../services/tablas'
import {
  TOPE_CRUCE,
  avisosCriterios,
  borradorDeTabla,
  disenoConCriterios,
  matricesDe,
  problemaCriterios,
} from '../../utils/criteriosTabla'
import type { BorradorCriteriosTabla } from '../../utils/criteriosTabla'
import type { CambioCriterio, NivelEscalaBorrador } from '../../types/criterios'
import type { TablaPersonalizada } from '../../types/tablas'
import '../CriteriosEvaluacion/CriteriosEvaluacion.css'
import './CriteriosTabla.css'

type Props = {
  tabla: TablaPersonalizada
  onVolver: () => void
  // Editores: pueden cambiar los criterios y ven el historial
  editable: boolean
  // Después de guardar: volver a leer las tablas
  onGuardado: () => Promise<void>
}

// Criterios de evaluación de una tabla creada: como los de las matrices originales, pero salen de sus matrices de
// cruce y de las listas que cruzan. Se aplican de inmediato (son estructura, no registros).
function CriteriosTabla({ tabla, onVolver, editable, onGuardado }: Props) {
  // null: solo lectura
  const [borrador, setBorrador] = useState<BorradorCriteriosTabla | null>(null)
  const [avisos, setAvisos] = useState<string[] | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [historial, setHistorial] = useState<CambioCriterio[] | null>(null)
  const [version, setVersion] = useState(0)

  const matrices = useMemo(() => matricesDe(tabla).filter((m) => !m.columna.archivada), [tabla])
  // Escalas: cada lista una vez, aunque varias matrices la usen
  const ejes = useMemo(() => [...new Set(matrices.flatMap((m) => [m.ejeY, m.ejeX]))], [matrices])
  const criterios = useMemo(() => {
    const nombres = new Map<string, string>()
    for (const c of tabla.columnas) {
      nombres.set(`tabla:${tabla.id}:matriz:${c.id}`, `Matriz de cálculo · ${c.nombre}`)
      nombres.set(`tabla:${tabla.id}:niveles:${c.id}`, `Niveles · ${c.nombre}`)
      nombres.set(`tabla:${tabla.id}:escala:${c.id}`, `Escala de ${c.nombre}`)
    }
    return nombres
  }, [tabla])

  useEffect(() => {
    if (!editable) return
    let vigente = true
    leerHistorialCriterios([...criterios.keys()])
      .then((h) => vigente && setHistorial(h))
      .catch(() => vigente && setHistorial(null))
    return () => {
      vigente = false
    }
  }, [editable, criterios, version])

  // El aviso de "guardado" se va solo
  useEffect(() => {
    if (!mensaje) return
    const t = setTimeout(() => setMensaje(null), 5000)
    return () => clearTimeout(t)
  }, [mensaje])

  const guardado = useMemo(() => borradorDeTabla(tabla), [tabla])
  const editando = editable && borrador !== null
  const vista = editando ? borrador : guardado

  function editar() {
    setBorrador(guardado)
    setError(null)
    setMensaje(null)
  }

  function cancelar() {
    setBorrador(null)
    setError(null)
  }

  function revisar() {
    if (!borrador) return
    const problema = problemaCriterios(tabla, borrador)
    setError(problema)
    if (problema) return
    const cambios = avisosCriterios(tabla, borrador)
    if (cambios.length) return setAvisos(cambios)
    setBorrador(null)
    setMensaje('Sin cambios: no se guardó nada')
  }

  async function guardar() {
    if (!borrador) return
    setAvisos(null)
    setGuardando(true)
    setError(null)
    try {
      // Se guarda la estructura completa: si otra persona la cambió mientras tanto, no se pisa lo suyo
      const actual = (await listarTablas()).find((t) => t.id === tabla.id)
      if (JSON.stringify(actual) !== JSON.stringify(tabla))
        throw new Error('la tabla cambió mientras la editabas. Recarga la página y vuelve a hacer el cambio')
      await modificarTabla(tabla.id, disenoConCriterios(tabla, borrador))
      await onGuardado()
      setBorrador(null)
      setMensaje('Cambios guardados')
      setVersion((v) => v + 1)
    } catch (e) {
      setError(`No se pudo guardar: ${(e as Error).message}`)
    } finally {
      setGuardando(false)
    }
  }

  const cambiarMatriz = (id: number, parte: Partial<BorradorCriteriosTabla['matrices'][number]>) =>
    setBorrador((b) => b && { ...b, matrices: { ...b.matrices, [id]: { ...b.matrices[id], ...parte } } })
  const cambiarEscala = (k: string, niveles: NivelEscalaBorrador[]) =>
    setBorrador((b) => b && { ...b, escalas: { ...b.escalas, [k]: niveles } })

  // Con varias matrices, cada tarjeta dice de cuál es
  const de = (nombre: string) => (matrices.length > 1 ? ` · ${nombre}` : '')

  return (
    <main className="dashboard criterios criterios-tabla">
      <Encabezado
        titulo="Criterios de evaluación"
        inicio={<BotonIcono icono="atras" titulo="Volver" disabled={guardando} onClick={onVolver} />}
      />
      <p className="criterios-contexto">{tabla.nombre}</p>

      {editable && (
        <div className={editando ? 'criterios-barra editando' : 'criterios-barra'}>
          <p>
            {editando
              ? 'Editando los criterios. Nada se guarda hasta que pulses Guardar; antes verás un resumen de lo que va a pasar.'
              : 'Los cambios se aplican de inmediato en toda la tabla y los ve todo el mundo: no pasan por “Publicar cambios”. Cada cambio queda en el historial.'}
          </p>
          <div className="criterios-barra-acciones">
            {editando ? (
              <>
                <button type="button" className="criterios-boton" disabled={guardando} onClick={cancelar}>
                  Cancelar
                </button>
                <button type="button" className="criterios-boton principal" disabled={guardando} onClick={revisar}>
                  <Icono nombre="guardar" />
                  {guardando ? 'Guardando…' : 'Guardar'}
                </button>
              </>
            ) : (
              <button type="button" className="criterios-boton principal" onClick={editar}>
                <Icono nombre="editar" />
                Editar criterios
              </button>
            )}
          </div>
          {error && <Alerta>{error}</Alerta>}
          <p className="criterios-mensaje" role="status">
            {mensaje}
          </p>
        </div>
      )}

      <div className="criterios-rejilla">
        {matrices.map(({ columna, calculo, ejeY, ejeX }) => {
          const { celdas, niveles } = vista.matrices[columna.id]
          const parte = { celdas, niveles, ejeY: vista.escalas[calculo.eje_y], ejeX: vista.escalas[calculo.eje_x] }
          return [
            <SeccionCriterio
              key={`m${columna.id}`}
              titulo={`Matriz de cálculo${de(columna.nombre)}`}
              editando={editando}
              descripcion={
                <>
                  Valor (peso) de {columna.nombre} donde se cruzan {ejeY.nombre} y {ejeX.nombre}, de 1 a {TOPE_CRUCE}.
                  El color es el nivel en que cae.
                  {editando && ' Si una escala gana niveles, aparecen celdas nuevas marcadas para llenarlas.'}
                </>
              }
            >
              <EditorMatriz
                def={{ resultado: columna.nombre, ejeY: { titulo: ejeY.nombre }, ejeX: { titulo: ejeX.nombre } }}
                borrador={parte}
                tope={TOPE_CRUCE}
                onCambio={editando ? (c) => cambiarMatriz(columna.id, { celdas: c }) : null}
              />
            </SeccionCriterio>,
            <SeccionCriterio
              key={`n${columna.id}`}
              titulo={`Niveles${de(columna.nombre)}`}
              editando={editando}
              descripcion="Qué valores de la matriz caen en cada nivel, su color y qué indica. Cada nivel empieza donde termina el anterior y el último sigue en adelante."
            >
              <EditorNiveles
                niveles={niveles}
                maximo={TOPE_CRUCE}
                abierto
                onCambio={editando ? (n) => cambiarMatriz(columna.id, { niveles: n }) : null}
              />
            </SeccionCriterio>,
          ]
        })}

        {ejes.map((eje) => (
          <SeccionCriterio
            key={eje.id}
            titulo={`Escala de ${eje.nombre}`}
            editando={editando}
            descripcion={
              editando
                ? 'Nombre y descripción de cada nivel; puedes insertar o quitar niveles. Si cambias un nombre, los registros que lo usan cambian con él; un nivel en uso no se puede quitar.'
                : 'Qué significa cada nivel.'
            }
          >
            <EditorEscala
              titulo={eje.nombre}
              niveles={vista.escalas[`c${eje.id}`]}
              maximo={50}
              largo={80}
              onCambio={editando ? (n) => cambiarEscala(`c${eje.id}`, n) : null}
            />
          </SeccionCriterio>
        ))}

        {editable && historial && (
          <section className="criterios-historial">
            <h2>Historial de cambios</h2>
            <p>Últimos cambios en los criterios de esta tabla.</p>
            <HistorialCriterios cambios={historial} nombre={(c) => criterios.get(c) ?? c} />
          </section>
        )}
      </div>

      {avisos && (
        <Confirmacion
          titulo="Guardar criterios de evaluación"
          mensaje={
            <>
              <p>Esto va a pasar:</p>
              <ul>
                {avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              <p>
                Se aplica de inmediato en «{tabla.nombre}», también en el modo lectura, y queda en el historial.
                ¿Guardar los cambios?
              </p>
            </>
          }
          confirmar="Guardar"
          onConfirmar={guardar}
          onCancelar={() => setAvisos(null)}
        />
      )}
    </main>
  )
}

export default CriteriosTabla
