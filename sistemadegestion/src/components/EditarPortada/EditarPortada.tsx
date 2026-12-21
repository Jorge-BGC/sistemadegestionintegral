import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { reducirImagen } from '../../utils/imagen'
import './EditarPortada.css'

// Formatos que se aceptan para la foto (se convierten a JPEG al subir)
const TIPOS = ['image/jpeg', 'image/png', 'image/webp']

type Props = {
  titulo: string
  // Foto que se ve ahora y la original (la del código)
  actual: string
  original: string
  // true si la que se ve ahora no es la original
  cambiada: boolean
  // archivo: foto nueva (ya reducida); null = volver a la original
  onGuardar: (archivo: File | null) => Promise<void>
  onCerrar: () => void
}

// Modo editor de la portada: cambia la foto del encabezado, con vista previa (con el degradado y el título encima)
function EditarPortada({ titulo, actual, original, cambiada, onGuardar, onCerrar }: Props) {
  const selector = useRef<HTMLInputElement>(null)
  // undefined: sin cambio · File: foto nueva · null: volver a la original
  const [eleccion, setEleccion] = useState<File | null | undefined>(undefined)
  const [vista, setVista] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // La vista previa de un archivo elegido usa una URL temporal: se libera al elegir otro y al cerrar
  const temporal = useRef<string | null>(null)
  useEffect(
    () => () => {
      if (temporal.current) URL.revokeObjectURL(temporal.current)
    },
    [],
  )

  function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    if (!TIPOS.includes(archivo.type)) return setError('La foto debe ser JPG, PNG o WEBP.')
    setError(null)
    if (temporal.current) URL.revokeObjectURL(temporal.current)
    temporal.current = URL.createObjectURL(archivo)
    setVista(temporal.current)
    setEleccion(archivo)
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (eleccion === undefined) return onCerrar()
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(eleccion === null ? null : await reducirImagen(eleccion))
      onCerrar()
    } catch (err) {
      setError((err as Error).message)
      setGuardando(false)
    }
  }

  const mostrada = eleccion === null ? original : eleccion ? (vista ?? actual) : actual
  const volverOriginal = eleccion === null ? false : eleccion !== undefined || cambiada

  return (
    <Modal titulo="Foto de la portada" onCerrar={onCerrar} ancho={640}>
      <form className="editar-portada" onSubmit={guardar}>
        <div
          className="editar-portada-vista"
          style={{ '--foto': `url("${mostrada}")` } as CSSProperties}
          aria-label="Vista previa"
        >
          <span>{titulo}</span>
        </div>
        <p className="editar-portada-ayuda">
          Usa una foto horizontal; se recorta para llenar el encabezado y se oscurece a la izquierda para que el título
          se lea. Se reduce a 1920 px de ancho al guardar. Lo ve todo el sitio después de «Publicar Cambios».
        </p>
        <div className="editar-portada-acciones">
          <button type="button" className="editar-portada-secundario" onClick={() => selector.current?.click()}>
            Elegir otra foto…
          </button>
          {volverOriginal && (
            <button type="button" className="editar-portada-enlace" onClick={() => setEleccion(null)}>
              Volver a la foto original
            </button>
          )}
          <input
            ref={selector}
            type="file"
            accept={TIPOS.join(',')}
            onChange={elegir}
            hidden
            aria-label="Archivo de la foto"
          />
        </div>
        {error && <p className="editar-portada-error">{error}</p>}
        <footer>
          <button type="button" className="editar-portada-secundario" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="editar-portada-guardar" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default EditarPortada
