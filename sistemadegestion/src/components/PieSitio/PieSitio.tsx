import { useState } from 'react'
import EditarContacto from '../EditarContacto/EditarContacto'
import Icono from '../Icono/Icono'
import { enlaceCorreo, type ClaveContacto } from '../../config/sitio'
import { useContactos } from '../../hooks/useContactos'
import { useModoEditorAbierto } from '../../hooks/useModoEditor'
import './PieSitio.css'

type Props = {
  // Con sesión: lee el borrador y, con el Modo editor abierto, cada botón lleva su lápiz para cambiar el correo
  editor: string | null
  // Tras guardar un correo (para encender "Publicar Cambios")
  onCambio: () => void
}

// Pie de todas las pantallas: el mismo contacto que la sección final del SharePoint "Documentos ISO México"
function PieSitio({ editor, onCambio }: Props) {
  const { listo, contactos, guardar } = useContactos(editor)
  const modoEditor = useModoEditorAbierto() && editor !== null
  const [editando, setEditando] = useState<ClaveContacto | null>(null)
  const actual = contactos.find((c) => c.clave === editando)

  return (
    <footer className="pie-sitio">
      <p>
        Ante cualquier duda relacionada al Sistema de Gestión Integral, no dudes en contactar al equipo de Gestión de
        Calidad y/o MASH.
      </p>
      {listo && (
        <div className="pie-sitio-contactos">
          {contactos.map((c) => (
            <span key={c.clave} className="pie-sitio-item">
              <a className="pie-sitio-contacto" href={enlaceCorreo(c.correo)} title={c.correo}>
                <Icono nombre="correo" />
                <span>
                  <strong>{c.nombre}</strong>
                  <small>Enviar correo</small>
                </span>
              </a>
              {modoEditor && (
                <button
                  type="button"
                  className="pie-sitio-lapiz"
                  title={`Cambiar el correo de «${c.nombre}»`}
                  aria-label={`Cambiar el correo de ${c.nombre}`}
                  onClick={() => setEditando(c.clave)}
                >
                  <Icono nombre="editar" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {actual && (
        <EditarContacto
          nombre={actual.nombre}
          correo={actual.correo}
          onGuardar={async (correo) => {
            await guardar(actual.clave, correo)
            onCambio()
          }}
          onCerrar={() => setEditando(null)}
        />
      )}
    </footer>
  )
}

export default PieSitio
