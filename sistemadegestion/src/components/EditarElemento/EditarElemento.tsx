import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Modal from '../Modal/Modal'
import { estiloColor } from '../../utils/color'
import { BUCKET_ICONOS, TIPOS_ICONO, problemaIcono } from '../../services/disposicion'
import { useUrlArchivo } from '../../hooks/useUrlArchivo'
import type { Personalizacion } from '../../services/disposicion'
import './EditarElemento.css'

// Colores sugeridos (sobrios, sin morado); además se puede elegir cualquiera
const COLORES = ['#1f8a52', '#0e7490', '#1d4ed8', '#334155', '#b45309', '#b91c1c']

type Props = {
  // Botón: nombre y color · título: solo el texto
  tipo: 'boton' | 'titulo'
  // Texto original (el del código); vacío o igual a él = sin cambio
  original: string
  actual: Personalizacion | undefined
  // archivo: icono nuevo por subir (null si no se eligió uno)
  onGuardar: (p: Personalizacion, archivo: File | null) => Promise<void>
  onCerrar: () => void
}

// Modal del "Modo editor": cambia el nombre (y el color, en botones) con vista previa
function EditarElemento({ tipo, original, actual, onGuardar, onCerrar }: Props) {
  const [texto, setTexto] = useState(actual?.texto ?? original)
  const [color, setColor] = useState<string | null>(actual?.color ?? null)
  // Icono: el guardado (ruta) o uno nuevo elegido (archivo, aún sin subir)
  const [iconoRuta, setIconoRuta] = useState<string | null>(actual?.icono ?? null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vistaIcono, setVistaIcono] = useState<string | null>(null)
  const selector = useRef<HTMLInputElement>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const esBoton = tipo === 'boton'
  const mostrado = texto.trim() || original
  const iconoGuardado = useUrlArchivo(BUCKET_ICONOS, iconoRuta)
  const iconoVisible = vistaIcono ?? iconoGuardado

  // Vista previa local del icono elegido: URL temporal que se libera al cambiarlo, quitarlo o cerrar
  const urlTemporal = useRef<string | null>(null)
  function vistaPrevia(nuevo: File | null) {
    if (urlTemporal.current) URL.revokeObjectURL(urlTemporal.current)
    urlTemporal.current = nuevo ? URL.createObjectURL(nuevo) : null
    setVistaIcono(urlTemporal.current)
  }
  useEffect(
    () => () => {
      if (urlTemporal.current) URL.revokeObjectURL(urlTemporal.current)
    },
    [],
  )

  function elegirIcono(e: ChangeEvent<HTMLInputElement>) {
    const elegido = e.target.files?.[0]
    e.target.value = ''
    if (!elegido) return
    const problema = problemaIcono(elegido)
    if (problema) {
      setError(problema)
      return
    }
    setError(null)
    setArchivo(elegido)
    vistaPrevia(elegido)
  }

  function quitarIcono() {
    setArchivo(null)
    vistaPrevia(null)
    setIconoRuta(null)
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    // Lo que sea igual al original no se guarda (así no hay "cambios" que publicar si no cambió nada)
    const p: Personalizacion = {
      texto: texto.trim() === '' || texto.trim() === original ? null : texto.trim(),
      color: esBoton ? color : null,
      icono: esBoton ? iconoRuta : null,
    }
    if (
      !archivo &&
      p.texto === (actual?.texto ?? null) &&
      p.color === (actual?.color ?? null) &&
      p.icono === (actual?.icono ?? null)
    ) {
      onCerrar()
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await onGuardar(p, archivo)
      onCerrar()
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={esBoton ? 'Editar botón' : 'Editar título'} onCerrar={onCerrar} ancho={480}>
      <form className="editar-elemento" onSubmit={guardar}>
        <div className="editar-elemento-vista" aria-label="Vista previa">
          <span className="editar-elemento-etiqueta">Vista previa</span>
          {esBoton ? (
            // Mismo estilo que los botones del menú (clase de Bienvenida), sin ser clicable
            <span className="bienvenida-boton editar-elemento-boton" style={estiloColor(color)}>
              {iconoVisible && <img className="bienvenida-icono" src={iconoVisible} alt="" />}
              {mostrado}
            </span>
          ) : (
            <span className="editar-elemento-titulo">{mostrado}</span>
          )}
        </div>

        <label>
          {esBoton ? 'Nombre del botón' : 'Texto del título'}
          <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={80} data-autofocus />
          {texto.trim() !== original && (
            <button type="button" className="editar-elemento-enlace" onClick={() => setTexto(original)}>
              Volver al original: “{original}”
            </button>
          )}
        </label>

        {esBoton && (
          <fieldset className="editar-elemento-colores">
            <legend>Color</legend>
            <div className="editar-elemento-muestras">
              <button
                type="button"
                className={color === null ? 'editar-elemento-muestra original elegida' : 'editar-elemento-muestra original'}
                onClick={() => setColor(null)}
                title="Color original (verde corporativo)"
                aria-label="Color original"
                aria-pressed={color === null}
              />
              {COLORES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={color === c ? 'editar-elemento-muestra elegida' : 'editar-elemento-muestra'}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  title={c}
                  aria-label={`Color ${c}`}
                  aria-pressed={color === c}
                />
              ))}
              <label className="editar-elemento-otro" title="Elegir otro color">
                Otro
                <input
                  type="color"
                  value={color ?? '#1f8a52'}
                  onChange={(e) => setColor(e.target.value.toLowerCase())}
                  aria-label="Elegir otro color"
                />
              </label>
            </div>
          </fieldset>
        )}

        {esBoton && (
          <div className="editar-elemento-icono">
            <span className="editar-elemento-subtitulo">Icono (opcional)</span>
            <div className="editar-elemento-icono-fila">
              <span className="editar-elemento-icono-muestra">
                {iconoVisible ? <img src={iconoVisible} alt="Icono elegido" /> : <span>Sin icono</span>}
              </span>
              <button type="button" className="editar-elemento-cancelar" onClick={() => selector.current?.click()}>
                {iconoVisible ? 'Cambiar icono' : 'Cargar icono'}
              </button>
              {iconoVisible && (
                <button type="button" className="editar-elemento-enlace" onClick={quitarIcono}>
                  Quitar icono
                </button>
              )}
              <input
                ref={selector}
                type="file"
                accept={TIPOS_ICONO.join(',')}
                onChange={elegirIcono}
                hidden
                aria-label="Archivo del icono"
              />
            </div>
            <small>Imagen pequeña (PNG, JPG, WEBP, GIF o SVG) de hasta 1 MB; se ve a la izquierda del nombre.</small>
          </div>
        )}

        {error && <p className="editar-elemento-error">{error}</p>}

        <footer>
          <button type="button" className="editar-elemento-cancelar" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="editar-elemento-guardar" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default EditarElemento
