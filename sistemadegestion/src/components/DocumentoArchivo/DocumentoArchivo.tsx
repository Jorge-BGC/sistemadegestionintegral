import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import Confirmacion from '../Confirmacion/Confirmacion'
import Encabezado from '../Encabezado/Encabezado'
import { TIPOS_PERMITIDOS, leerDocumento, problemaArchivo, quitarDocumento, subirDocumento } from '../../services/documentos'
import type { ArchivoDocumento, Documento } from '../../services/documentos'
import { usuarioDe } from '../../utils/usuario'
import './DocumentoArchivo.css'

type Props = {
  // Qué documento: título, tabla y bucket (src/config/documentos.ts)
  documento: Documento
  onVolver: () => void
  // Editor: ve y cambia el borrador · lectura: ve lo publicado
  editable: boolean
  // Tras subir o quitar: avisa que hay cambios sin publicar
  onCambio?: () => void
}

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

// Pantalla de un documento de un solo archivo (Política Integral; Misión, Visión y Valores): muestra la
// imagen o el PDF vigente; los editores lo agregan, reemplazan o quitan
function DocumentoArchivo({ documento, onVolver, editable, onCambio }: Props) {
  const { titulo } = documento
  const [archivo, setArchivo] = useState<ArchivoDocumento | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [quitando, setQuitando] = useState(false)
  const [version, setVersion] = useState(0)
  const selector = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let vigente = true
    leerDocumento(documento, !editable)
      .then((a) => {
        if (!vigente) return
        setArchivo(a)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [documento, editable, version])

  async function elegir(e: ChangeEvent<HTMLInputElement>) {
    const elegido = e.target.files?.[0]
    e.target.value = '' // para poder elegir el mismo archivo otra vez
    if (!elegido) return
    const problema = problemaArchivo(elegido)
    if (problema) {
      setError(problema)
      return
    }
    setSubiendo(true)
    setError(null)
    try {
      await subirDocumento(documento, elegido)
      setVersion((v) => v + 1)
      onCambio?.()
    } catch (err) {
      setError(`No se pudo subir el archivo: ${(err as Error).message}`)
    } finally {
      setSubiendo(false)
    }
  }

  async function quitar() {
    setQuitando(false)
    setError(null)
    try {
      await quitarDocumento(documento)
      setVersion((v) => v + 1)
      onCambio?.()
    } catch (err) {
      setError(`No se pudo quitar el archivo: ${(err as Error).message}`)
    }
  }

  const esPdf = archivo?.tipo === 'application/pdf'

  return (
    <main className="dashboard documento">
      <Encabezado titulo={titulo} inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />}>
        {editable && (
          <div className="documento-acciones">
            <button
              type="button"
              className="documento-boton principal"
              disabled={subiendo || archivo === undefined}
              onClick={() => selector.current?.click()}
            >
              {subiendo ? 'Subiendo…' : archivo ? 'Reemplazar archivo' : 'Agregar archivo'}
            </button>
            {archivo && (
              <button type="button" className="documento-boton" disabled={subiendo} onClick={() => setQuitando(true)}>
                Quitar
              </button>
            )}
            <input
              ref={selector}
              type="file"
              accept={TIPOS_PERMITIDOS.join(',')}
              onChange={elegir}
              hidden
              aria-label={`Archivo de ${titulo}`}
            />
          </div>
        )}
      </Encabezado>

      {error && <Alerta>{error}</Alerta>}

      {editable && (
        <p className="documento-nota">
          Imagen (PNG, JPG, WEBP, GIF) o PDF de hasta 20 MB. El modo lectura verá el archivo cuando uses{' '}
          <b>Publicar Cambios</b>.
        </p>
      )}

      {archivo === undefined && !error && <p className="documento-vacio">Cargando…</p>}

      {archivo === null && (
        <p className="documento-vacio">
          {editable
            ? `Todavía no hay archivo. Usa "Agregar archivo" para subir ${titulo}.`
            : `${titulo} todavía no se ha publicado.`}
        </p>
      )}

      {archivo && (
        <section className="documento-documento">
          <header>
            <span className="documento-nombre">{archivo.nombre}</span>
            {editable && (
              <span className="documento-detalle">
                Subido por {usuarioDe(archivo.subido_por)} · {fechaHora(archivo.subido)}
              </span>
            )}
            <a href={archivo.url} target="_blank" rel="noreferrer">
              Abrir en otra pestaña
            </a>
          </header>
          {esPdf ? (
            <iframe className="documento-pdf" src={archivo.url} title={`${titulo}: ${archivo.nombre}`} />
          ) : (
            <img className="documento-imagen" src={archivo.url} alt={`${titulo}: ${archivo.nombre}`} />
          )}
        </section>
      )}

      {quitando && (
        <Confirmacion
          titulo="Quitar archivo"
          mensaje={`Se quitará el archivo de ${titulo}. El modo lectura lo seguirá viendo hasta que publiques los cambios.`}
          confirmar="Quitar"
          peligro
          onConfirmar={quitar}
          onCancelar={() => setQuitando(false)}
        />
      )}
    </main>
  )
}

export default DocumentoArchivo
