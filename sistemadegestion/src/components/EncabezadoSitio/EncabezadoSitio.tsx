import { Fragment, type ReactNode } from 'react'
import logo from '../../assets/logo.png'
import { SHAREPOINT_URL } from '../../config/sitio'
import { useNavegacionBloqueada } from '../../hooks/useBloqueoNavegacion'
import Icono from '../Icono/Icono'
import './EncabezadoSitio.css'

// Un paso de la ruta: el último es la pantalla actual (sin onIr)
export type Miga = { titulo: string; onIr?: () => void }

type Props = {
  // Ruta desde el inicio hasta la pantalla actual
  migas: Miga[]
  onInicio: () => void
  // A la derecha: la barra de sesión del editor (vacío en modo lectura)
  children?: ReactNode
}

const AVISO_BLOQUEO = 'Termina o cancela lo que estás editando para salir de esta pantalla'

// Franja superior fija en todas las pantallas, con el mismo estilo que el sitio de SharePoint "Documentos ISO México":
// arriba el logo y el nombre; abajo la ruta (como su barra de navegación) y el enlace al SharePoint
function EncabezadoSitio({ migas, onInicio, children }: Props) {
  const bloqueada = useNavegacionBloqueada()
  return (
    <header className="encabezado-sitio">
      <div className="encabezado-sitio-fila">
        <button
          type="button"
          className="encabezado-sitio-marca"
          onClick={onInicio}
          disabled={bloqueada}
          title={bloqueada ? AVISO_BLOQUEO : 'Ir al inicio'}
        >
          <img className="encabezado-sitio-logo" src={logo} alt="Styropek" />
          <span className="encabezado-sitio-titulo">Sistema de Gestión Integral</span>
        </button>
        {children}
      </div>
      <nav className="encabezado-sitio-navegacion" aria-label="Ruta">
        <ol className="encabezado-sitio-migas">
          {migas.map((m, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <li className="encabezado-sitio-separador" aria-hidden="true">
                  ›
                </li>
              )}
              <li>
                {m.onIr ? (
                  <button
                    type="button"
                    onClick={m.onIr}
                    disabled={bloqueada}
                    title={bloqueada ? AVISO_BLOQUEO : undefined}
                  >
                    {m.titulo}
                  </button>
                ) : (
                  <span aria-current="page">{m.titulo}</span>
                )}
              </li>
            </Fragment>
          ))}
        </ol>
        <a className="encabezado-sitio-sharepoint" href={SHAREPOINT_URL} target="_blank" rel="noreferrer">
          Documentos ISO
          <Icono nombre="externo" />
        </a>
      </nav>
    </header>
  )
}

export default EncabezadoSitio
