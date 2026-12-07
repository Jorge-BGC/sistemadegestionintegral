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
import ReglaAutomatica from '../ReglaAutomatica/ReglaAutomatica'
import SeccionCriterio from '../SeccionCriterio/SeccionCriterio'
import { criteriosDe, nombreCriterio } from '../../config/criterios'
import { cargarCriterios, guardarCriterios, leerHistorialCriterios } from '../../services/criterios'
import { borradorDe, maximoDe } from '../../utils/criterios'
import type { BorradorCriterios, CambioCriterio, DatosCriterios, DefinicionCriterios } from '../../types/criterios'
import './CriteriosEvaluacion.css'

type Props = {
  definicion: DefinicionCriterios
  onVolver: () => void
  // Editores: pueden cambiar los criterios y ven el historial
  editable: boolean
}

// Criterios de evaluación de una sección: la matriz de cálculo, sus niveles, el cálculo automático (si tiene)
// y las escalas. Todos los ven; los editores cambian cualquier parte —también agregar o quitar niveles—
// sin depender de un programador. Todo se guarda junto (una parte depende de otra: una escala más grande
// agranda la matriz) y se aplica de inmediato, sin pasar por "Publicar cambios". Queda en el historial.
function CriteriosEvaluacion({ definicion: def, onVolver, editable }: Props) {
  const [datos, setDatos] = useState<DatosCriterios | null>(null)
  const [historial, setHistorial] = useState<CambioCriterio[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  // null: solo lectura
  const [borrador, setBorrador] = useState<BorradorCriterios | null>(null)
  // Avisos de lo que va a pasar, mientras se pide confirmar
  const [avisos, setAvisos] = useState<string[] | null>(null)
  const [ocupado, setOcupado] = useState<'revisando' | 'guardando' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    cargarCriterios(def)
      .then((d) => {
        if (!vigente) return
        setDatos(d)
        setErrorCarga(null)
      })
      .catch((e: Error) => vigente && setErrorCarga(e.message))
    if (editable) {
      leerHistorialCriterios(criteriosDe(def))
        .then((h) => vigente && setHistorial(h))
        .catch(() => vigente && setHistorial(null))
    }
    return () => {
      vigente = false
    }
  }, [def, editable, version])

  // El aviso de "guardado" se va solo
  useEffect(() => {
    if (!mensaje) return
    const t = setTimeout(() => setMensaje(null), 5000)
    return () => clearTimeout(t)
  }, [mensaje])

  const guardado = useMemo(() => (datos ? borradorDe(def, datos) : null), [def, datos])
  const vista = borrador ?? guardado
  const editando = borrador !== null
  const cambiar = (parte: Partial<BorradorCriterios>) => setBorrador((b) => b && { ...b, ...parte })

  function editar() {
    setBorrador(guardado)
    setError(null)
    setMensaje(null)
  }

  function cancelar() {
    setBorrador(null)
    setError(null)
  }

  // Primero la base revisa todo sin guardar y dice qué va a pasar; luego se confirma
  async function revisar() {
    if (!borrador) return
    setOcupado('revisando')
    setError(null)
    try {
      const r = await guardarCriterios(def, borrador, false)
      if (r.cambio) {
        setAvisos(r.avisos)
      } else {
        setBorrador(null)
        setMensaje('Sin cambios: no se guardó nada')
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setOcupado(null)
    }
  }

  async function guardar() {
    if (!borrador) return
    setAvisos(null)
    setOcupado('guardando')
    setError(null)
    try {
      await guardarCriterios(def, borrador, true)
      setBorrador(null)
      setMensaje('Cambios guardados')
      setVersion((v) => v + 1)
    } catch (e) {
      setError(`No se pudo guardar: ${(e as Error).message}`)
    } finally {
      setOcupado(null)
    }
  }

  const resultado = def.resultado.toLowerCase()
  const maximo = vista ? maximoDe(vista) : 0
  const textoEscala = editando
    ? 'Nombre y descripción de cada nivel; puedes insertar o quitar niveles (de 2 a 10). Los registros conservan su nivel aunque cambie su número; los de un nivel que se quita pasan al nivel de abajo.'
    : 'Qué significa cada nivel.'

  return (
    <main className="dashboard criterios">
      <Encabezado
        titulo="Criterios de evaluación"
        inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />}
      />
      <p className="criterios-contexto">{def.seccion}</p>

      {errorCarga && <Alerta>No se pudieron cargar los criterios — {errorCarga}</Alerta>}
      {!errorCarga && !vista && <p className="criterios-cargando">Cargando…</p>}

      {editable && vista && (
        <div className={editando ? 'criterios-barra editando' : 'criterios-barra'}>
          <p>
            {editando
              ? 'Editando los criterios. Nada se guarda hasta que pulses Guardar; antes verás un resumen de lo que va a pasar.'
              : 'Los cambios se aplican de inmediato en todas las matrices de esta sección y los ve todo el mundo: no pasan por “Publicar cambios”. Cada cambio queda en el historial.'}
          </p>
          <div className="criterios-barra-acciones">
            {editando ? (
              <>
                <button type="button" className="criterios-boton" disabled={ocupado !== null} onClick={cancelar}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="criterios-boton principal"
                  disabled={ocupado !== null}
                  onClick={revisar}
                >
                  <Icono nombre="guardar" />
                  {ocupado === 'revisando' ? 'Revisando…' : ocupado === 'guardando' ? 'Guardando…' : 'Guardar'}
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

      {vista && (
        <div className="criterios-rejilla">
          <SeccionCriterio
            titulo="Matriz de cálculo"
            editando={editando}
            descripcion={
              <>
                Valor de {resultado} donde se cruzan {def.ejeY.titulo.toLowerCase()} y {def.ejeX.titulo.toLowerCase()}{' '}
                (de 1 a {maximo}, uno por celda). El color es el nivel en que cae.
                {editando && ' Si una escala gana niveles, aparecen celdas nuevas marcadas para llenarlas.'}
              </>
            }
          >
            <EditorMatriz def={def} borrador={vista} onCambio={editando ? (celdas) => cambiar({ celdas }) : null} />
          </SeccionCriterio>

          <SeccionCriterio
            titulo={def.tituloNiveles}
            editando={editando}
            descripcion={`Qué valores de la matriz caen en cada nivel, su color y qué indica. Cada nivel empieza donde termina el anterior y el último llega a ${maximo}. Los niveles que cuentan en «${def.indicador}» se suman en ese indicador de la Información Visual.`}
          >
            <EditorNiveles
              niveles={vista.niveles}
              maximo={maximo}
              indicador={def.indicador}
              onCambio={editando ? (niveles) => cambiar({ niveles }) : null}
            />
          </SeccionCriterio>

          {def.automatico && (
            <SeccionCriterio
              titulo={def.automatico === 'probabilidad' ? 'Probabilidad automática' : 'Frecuencia automática'}
              editando={editando}
              descripcion={
                def.automatico === 'probabilidad'
                  ? 'Cómo baja sola la probabilidad de los riesgos que ya ocurrieron, contando desde el cierre de sus acciones. Al guardar se recalcula de inmediato.'
                  : 'Cómo se calcula sola la frecuencia de los aspectos con materializaciones registradas. Al guardar se recalcula de inmediato.'
              }
            >
              <ReglaAutomatica
                tipo={def.automatico}
                escala={vista.ejeX}
                frecMeses={vista.frecMeses}
                onCambio={editando ? (ejeX, frecMeses) => cambiar({ ejeX, frecMeses }) : null}
              />
            </SeccionCriterio>
          )}

          <SeccionCriterio titulo={`Escala de ${def.ejeY.titulo}`} editando={editando} descripcion={textoEscala}>
            <EditorEscala
              titulo={def.ejeY.titulo}
              niveles={vista.ejeY}
              onCambio={editando ? (ejeY) => cambiar({ ejeY }) : null}
            />
          </SeccionCriterio>

          <SeccionCriterio titulo={`Escala de ${def.ejeX.titulo}`} editando={editando} descripcion={textoEscala}>
            <EditorEscala
              titulo={def.ejeX.titulo}
              niveles={vista.ejeX}
              onCambio={editando ? (ejeX) => cambiar({ ejeX }) : null}
            />
          </SeccionCriterio>

          {editable && historial && (
            <section className="criterios-historial">
              <h2>Historial de cambios</h2>
              <p>Últimos cambios en los criterios de esta sección.</p>
              <HistorialCriterios cambios={historial} nombre={(c) => nombreCriterio(def, c)} />
            </section>
          )}
        </div>
      )}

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
                Se aplica de inmediato en todas las matrices de «{def.seccion}», también en el modo lectura, y queda en
                el historial. ¿Guardar los cambios?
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

export default CriteriosEvaluacion
