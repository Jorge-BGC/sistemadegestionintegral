import { lazy, Suspense, useEffect, useState } from 'react'
import BarraSesion from './components/BarraSesion/BarraSesion'
import Bienvenida from './components/Bienvenida/Bienvenida'
import Confirmacion from './components/Confirmacion/Confirmacion'
import InicioSesion from './components/InicioSesion/InicioSesion'
import PanelRegistros from './components/PanelRegistros/PanelRegistros'
import { MATRICES_ASPECTOS, type MatrizAspectos } from './config/aspectos'
import {
  DOCUMENTOS,
  DOCUMENTOS_PORTADA,
  IDIOMAS,
  NORMAS,
  claveCertificado,
  menuNorma,
  type ClaveDocumento,
  type Idioma,
  type MenuNorma,
  type Norma,
} from './config/documentos'
import { MATRICES_OPORTUNIDADES, type MatrizOportunidades } from './config/matricesOportunidades'
import { MATRICES_RIESGOS, type MatrizRiesgos } from './config/matricesRiesgos'
import { useDisposicion } from './hooks/useDisposicion'
import type { Personalizacion } from './services/disposicion'
import { usePublicacion } from './hooks/usePublicacion'
import { useSesion } from './hooks/useSesion'
import { cerrarSesion } from './services/sesion'

// Los paneles de Información Visual se descargan solo cuando alguien los abre (aligera la carga inicial)
const InformacionRiesgos = lazy(() => import('./components/InformacionRiesgos/InformacionRiesgos'))
const InformacionAspectos = lazy(() => import('./components/InformacionAspectos/InformacionAspectos'))
const InformacionOportunidades = lazy(() => import('./components/InformacionOportunidades/InformacionOportunidades'))
const DocumentoArchivo = lazy(() => import('./components/DocumentoArchivo/DocumentoArchivo'))

// Menús: inicio → riesgos / oportunidades / ambiental (submenús, con Información Visual al final)
type Vista =
  | 'inicio'
  | 'riesgos'
  | 'informacion'
  | 'informacion_aspectos'
  | 'oportunidades_menu'
  | 'informacion_oportunidades'
  | 'ambiental'
  | MatrizRiesgos
  | MatrizAspectos
  | MatrizOportunidades
  | ClaveDocumento
  | 'certificados'
  | MenuNorma

const esMatrizRiesgos = (v: Vista): v is MatrizRiesgos => v in MATRICES_RIESGOS
const esMatrizAspectos = (v: Vista): v is MatrizAspectos => v in MATRICES_ASPECTOS
const esMatrizOportunidades = (v: Vista): v is MatrizOportunidades => v in MATRICES_OPORTUNIDADES
const esDocumento = (v: Vista): v is ClaveDocumento => v in DOCUMENTOS
const normaDeMenu = (v: Vista) => (Object.keys(NORMAS) as Norma[]).find((n) => menuNorma(n) === v)

// Acceso discreto de editores: tusitio/#editar abre el formulario de inicio de sesión.
// Con "#" funciona en cualquier hosting sin configurar redirecciones.
const HASH_EDITAR = '#editar'
const pideAcceso = () => window.location.hash === HASH_EDITAR

function quitarHash() {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}

function App() {
  const [vista, setVista] = useState<Vista>('inicio')
  const ir = (v: Vista) => () => setVista(v)
  const { editor } = useSesion()
  const publicacion = usePublicacion(editor)
  const disposicion = useDisposicion(editor)
  const [acceso, setAcceso] = useState(pideAcceso)

  // Con sesión, la barra fija del editor ocupa la esquina superior: las pantallas bajan para no quedar debajo
  useEffect(() => {
    document.body.classList.toggle('con-sesion', editor !== null)
  }, [editor])

  // Por si se escribe #editar con la página ya abierta
  useEffect(() => {
    const revisar = () => setAcceso(pideAcceso())
    window.addEventListener('hashchange', revisar)
    return () => window.removeEventListener('hashchange', revisar)
  }, [])

  function cerrarAcceso() {
    quitarHash()
    setAcceso(false)
  }

  function pantalla() {
    const editable = editor !== null
    // Orden, nombres, colores y título de un menú y, para editores, el "Modo editor"
    const menu = (clave: string) => ({
      orden: disposicion.orden(clave),
      personalizacion: disposicion.personalizacion(clave),
      editor: editable
        ? {
            onGuardarOrden: async (claves: string[] | null) => {
              await disposicion.guardarOrden(clave, claves)
              publicacion.revisar()
            },
            onGuardarElemento: async (elemento: string, p: Personalizacion, archivo: File | null) => {
              await disposicion.guardarElemento(clave, elemento, p, archivo)
              publicacion.revisar()
            },
          }
        : undefined,
    })

    if (esMatrizRiesgos(vista)) {
      const { titulo, modulo } = MATRICES_RIESGOS[vista]
      return (
        <PanelRegistros
          key={vista}
          titulo={titulo}
          modulo={modulo}
          onVolver={ir('riesgos')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    if (esMatrizAspectos(vista)) {
      const { titulo, modulo } = MATRICES_ASPECTOS[vista]
      return (
        <PanelRegistros
          key={vista}
          titulo={titulo}
          modulo={modulo}
          onVolver={ir('ambiental')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    if (esDocumento(vista)) {
      return (
        <DocumentoArchivo
          key={vista}
          documento={DOCUMENTOS[vista]}
          onVolver={ir(DOCUMENTOS[vista].menu)}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    // Certificados → norma → idioma (Inglés / Español / Portugués) → su archivo
    const norma = normaDeMenu(vista)
    if (norma) {
      return (
        <Bienvenida
          key={vista}
          {...menu(vista)}
          titulo={NORMAS[norma]}
          onVolver={ir('certificados')}
          opciones={(Object.keys(IDIOMAS) as Idioma[]).map((i) => ({
            titulo: IDIOMAS[i],
            onAbrir: ir(claveCertificado(norma, i)),
          }))}
        />
      )
    }

    if (esMatrizOportunidades(vista)) {
      const { titulo, modulo } = MATRICES_OPORTUNIDADES[vista]
      return (
        <PanelRegistros
          key={vista}
          titulo={`Evaluación de Oportunidades · ${titulo}`}
          modulo={modulo}
          onVolver={ir('oportunidades_menu')}
          editable={editable}
          onCambio={publicacion.revisar}
        />
      )
    }

    switch (vista) {
      case 'certificados':
        return (
          <Bienvenida
            key="certificados"
            {...menu('certificados')}
            titulo="Certificados"
            onVolver={ir('inicio')}
            opciones={(Object.keys(NORMAS) as Norma[]).map((n) => ({ titulo: NORMAS[n], onAbrir: ir(menuNorma(n)) }))}
          />
        )
      case 'informacion':
        return <InformacionRiesgos onVolver={ir('riesgos')} publicados={!editable} />
      case 'riesgos':
        return (
          <Bienvenida
            key="riesgos"
            {...menu('riesgos')}
            titulo="Matriz de Riesgos"
            onVolver={ir('inicio')}
            opciones={(Object.keys(MATRICES_RIESGOS) as MatrizRiesgos[]).map((v) => ({
              titulo: MATRICES_RIESGOS[v].titulo,
              onAbrir: ir(v),
            }))}
            secundarias={[{ titulo: 'Información Visual', onAbrir: ir('informacion') }]}
          />
        )
      case 'ambiental':
        return (
          <Bienvenida
            key="ambiental"
            {...menu('ambiental')}
            titulo="Matriz de Aspectos e Impactos Ambientales"
            onVolver={ir('inicio')}
            opciones={(Object.keys(MATRICES_ASPECTOS) as MatrizAspectos[]).map((v) => ({
              titulo: MATRICES_ASPECTOS[v].titulo,
              onAbrir: ir(v),
            }))}
            secundarias={[{ titulo: 'Información Visual', onAbrir: ir('informacion_aspectos') }]}
          />
        )
      case 'informacion_aspectos':
        return <InformacionAspectos onVolver={ir('ambiental')} publicados={!editable} />
      case 'oportunidades_menu':
        return (
          <Bienvenida
            key="oportunidades_menu"
            {...menu('oportunidades_menu')}
            titulo="Evaluación de Oportunidades"
            onVolver={ir('inicio')}
            opciones={(Object.keys(MATRICES_OPORTUNIDADES) as MatrizOportunidades[]).map((v) => ({
              titulo: MATRICES_OPORTUNIDADES[v].titulo,
              onAbrir: ir(v),
            }))}
            secundarias={[{ titulo: 'Información Visual', onAbrir: ir('informacion_oportunidades') }]}
          />
        )
      case 'informacion_oportunidades':
        return <InformacionOportunidades onVolver={ir('oportunidades_menu')} publicados={!editable} />
      default:
        return (
          <Bienvenida
            key="inicio"
            {...menu('inicio')}
            titulo="Sistema de Gestión Integral"
            opciones={[
              { titulo: 'Matriz de Riesgos', onAbrir: ir('riesgos') },
              { titulo: 'Evaluación de Oportunidades', onAbrir: ir('oportunidades_menu') },
              { titulo: 'Matriz de Aspectos e Impactos Ambientales', onAbrir: ir('ambiental') },
              ...DOCUMENTOS_PORTADA.map((d) => ({ titulo: DOCUMENTOS[d].titulo, onAbrir: ir(d) })),
              { titulo: 'Certificados', onAbrir: ir('certificados') },
            ]}
          />
        )
    }
  }

  return (
    <>
      <Suspense fallback={<p className="cargando-pantalla">Cargando…</p>}>{pantalla()}</Suspense>
      {editor && (
        <BarraSesion
          editor={editor}
          pendiente={publicacion.pendiente}
          publicando={publicacion.publicando}
          error={publicacion.error}
          onPublicar={publicacion.pedirPublicar}
          onCerrarSesion={cerrarSesion}
        />
      )}
      {editor && publicacion.confirmando && (
        <Confirmacion
          titulo="Publicar cambios"
          mensaje="Los cambios que hiciste serán visibles para todos en el modo lectura. ¿Quieres publicarlos?"
          confirmar="Publicar"
          onConfirmar={publicacion.publicar}
          onCancelar={publicacion.cancelarPublicar}
        />
      )}
      {acceso && !editor && <InicioSesion onListo={cerrarAcceso} onCerrar={cerrarAcceso} />}
    </>
  )
}

export default App
