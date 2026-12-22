import type { ReactNode } from 'react'
import BotonIcono from '../BotonIcono/BotonIcono'
import Encabezado from '../Encabezado/Encabezado'
import './GuiaUso.css'

type Props = {
  onVolver: () => void
}

type Tema = { id: string; titulo: string; contenido: ReactNode }

// Guía de uso para editores: cómo hacer lo de todos los días sin preguntarle a nadie. Cada tema se abre y cierra;
// los nombres de los botones van en negritas, igual que en el sitio
const TEMAS: Tema[] = [
  {
    id: 'entrar',
    titulo: 'Entrar como editor y tu contraseña',
    contenido: (
      <>
        <ol>
          <li>
            Abre el sitio agregando <b>#editar</b> al final de la dirección e inicia sesión con tu correo y tu
            contraseña.
          </li>
          <li>
            Arriba a la derecha aparece el círculo con tu inicial: ahí están <b>Mi contraseña</b> (para cambiarla) y{' '}
            <b>Cerrar sesión</b>.
          </li>
        </ol>
        <p>Si olvidaste tu contraseña, pide a un administrador que te asigne una nueva desde Usuarios.</p>
      </>
    ),
  },
  {
    id: 'publicar',
    titulo: 'Borrador y publicación',
    contenido: (
      <>
        <p>
          Lo que agregas, cambias o borras se guarda en un <b>borrador</b>: los visitantes no lo ven todavía. Cuando
          hay algo sin publicar, el botón de arriba dice <b>Publicar Cambios</b> en verde; si no, dice{' '}
          <b>Todo publicado</b>.
        </p>
        <ol>
          <li>Haz tus cambios y revísalos.</li>
          <li>
            Pulsa <b>Publicar Cambios</b> y confirma. Se publica todo a la vez (todas las matrices, tablas, documentos
            y menús).
          </li>
        </ol>
        <p>
          No pasan por el borrador: los <b>criterios de evaluación</b> y los <b>usuarios</b>, que se aplican al
          guardar.
        </p>
      </>
    ),
  },
  {
    id: 'registros',
    titulo: 'Agregar, editar y borrar registros',
    contenido: (
      <ul>
        <li>
          <b>Agregar:</b> el botón <b>+</b> arriba de la tabla. Los campos obligatorios no te dejan guardar vacíos.
        </li>
        <li>
          <b>Editar:</b> el lápiz de la fila; guarda o cancela al terminar.
        </li>
        <li>
          <b>Borrar:</b> el bote de basura de la fila (pide confirmación). Un borrado se puede restaurar durante 30
          días (ver «Historial y restaurar»).
        </li>
        <li>
          <b>Comentarios:</b> al llenar, el botón <b>i</b> junto a un campo agrega un comentario (en las columnas que lo
          permiten; se elige en <b>Editar estructura</b> con «Permitir comentario»). Se guarda con el registro y en la
          tabla aparece como una «i» en esa celda; no cuenta para filtros ni Información Visual.
        </li>
        <li>Recuerda publicar para que los visitantes vean los cambios.</li>
      </ul>
    ),
  },
  {
    id: 'buscar',
    titulo: 'Buscar, filtrar, ordenar y elegir columnas',
    contenido: (
      <ul>
        <li>
          <b>Buscar en la tabla…</b> encuentra el texto en cualquier columna; <b>Filtrar por…</b> deja solo los
          registros con un valor.
        </li>
        <li>
          <b>Solo con cambios recientes</b> deja las filas resaltadas por un cambio.
        </li>
        <li>
          Pulsa el título de una columna para ordenar por ella; otra vez, al revés; una tercera, como estaba.
        </li>
        <li>
          <b>Columnas</b> oculta las columnas que no necesitas ver; se recuerda solo en tu navegador y no le cambia
          nada a nadie más. <b>Mostrar todas</b> las regresa.
        </li>
        <li>
          La búsqueda y los filtros se conservan mientras la pestaña siga abierta; <b>Quitar búsqueda y filtros</b>{' '}
          los limpia.
        </li>
      </ul>
    ),
  },
  {
    id: 'exportar',
    titulo: 'Exportar a Excel e imprimir',
    contenido: (
      <ul>
        <li>
          <b>Exportar a Excel</b> descarga lo que estás viendo: con la búsqueda, los filtros y sin las columnas
          ocultas.
        </li>
        <li>
          <b>Imprimir</b> saca la tabla en hoja horizontal, con un encabezado que dice qué filtros tenía. Para un PDF,
          elige «Guardar como PDF» como impresora.
        </li>
      </ul>
    ),
  },
  {
    id: 'historial',
    titulo: 'Historial y restaurar',
    contenido: (
      <ul>
        <li>
          El <b>reloj</b> de cada fila muestra todo lo que le ha pasado a ese registro: quién, cuándo y qué cambió
          (antes → después).
        </li>
        <li>
          En un cambio hecho por una persona, <b>Volver al valor anterior</b> regresa solo ese dato a como estaba (pide
          confirmación). Queda en el borrador: después, publica.
        </li>
        <li>
          <b>Historial</b>, arriba de la tabla, muestra los movimientos más recientes de toda la tabla. En la pestaña{' '}
          <b>Borrados (se pueden restaurar)</b> está <b>Restaurar</b>: regresa el registro al borrador con su mismo
          número. Después, publica.
        </li>
        <li>Pasados 30 días, un borrado ya no se puede restaurar.</li>
      </ul>
    ),
  },
  {
    id: 'criterios',
    titulo: 'Criterios de evaluación',
    contenido: (
      <>
        <p>
          Matriz de cálculo, niveles, escalas, cálculos automáticos y el resaltado de cambios. Están en el menú de
          cada sección (y arriba de las tablas creadas que tienen una matriz de cruce).
        </p>
        <ol>
          <li>
            <b>Editar criterios</b> → haz los cambios → <b>Guardar</b>.
          </li>
          <li>Lee el resumen de lo que va a pasar y confirma. Se aplica de inmediato, sin publicar.</li>
        </ol>
        <p>
          Si te equivocaste, en el <b>Historial de cambios</b> de la misma pantalla está{' '}
          <b>Volver a como estaba</b> en el último cambio de cada parte: carga cómo estaba para que lo revises y lo
          guardes igual que cualquier cambio.
        </p>
      </>
    ),
  },
  {
    id: 'resaltado',
    titulo: 'Filas resaltadas',
    contenido: (
      <p>
        Las filas que reciben un cambio se pintan de un color (amarillo durante un año, si no se cambia) para que se
        note qué se movió. El color y cuánto dura se eligen en <b>Criterios de evaluación</b> →{' '}
        <b>Resaltado de cambios</b>.
      </p>
    ),
  },
  {
    id: 'crear',
    titulo: 'Crear botones, páginas y tablas',
    contenido: (
      <>
        <ol>
          <li>
            En el menú donde debe ir, pulsa <b>Crear</b> (abajo a la derecha).
          </li>
          <li>
            Escribe el nombre y elige: <b>página con botones</b>, <b>tabla</b> (luego diseñas sus columnas) o{' '}
            <b>archivo</b> (imagen o PDF). En <b>Matriz de Riesgos</b> también hay <b>proceso</b> (su matriz de riesgos y
            su evaluación de oportunidades) y en <b>Matriz de Aspectos</b>, <b>área</b> (con sus procesos y actividades).
          </li>
          <li>Llénalo y publica para que lo vean los visitantes.</li>
        </ol>
        <p>
          En una tabla creada, <b>Editar estructura</b> cambia sus columnas (también su tipo: una vista previa muestra
          cómo quedará cada dato antes de guardar), y <b>Importar desde Excel</b> carga muchos registros a la vez: revisa
          la columna <b>Revisión</b> antes de agregarlos. En las matrices, <b>Editar estructura</b> también cambia los
          títulos de grupo, y sus columnas calculadas pueden usar las columnas originales (por ejemplo, Severidad ×
          Probabilidad o los días desde la Fecha de incorporación). En un proceso o un área creada, <b>Datos del proceso</b> / <b>Datos del área</b> (arriba de su
          matriz) cambia sus actividades y procesos.
        </p>
      </>
    ),
  },
  {
    id: 'modo-editor',
    titulo: 'Modo editor: acomodar y personalizar',
    contenido: (
      <ul>
        <li>Arrastra los botones para cambiar su orden y pulsa <b>Guardar orden</b>.</li>
        <li>El lápiz de cada botón cambia su nombre, su color y su icono.</li>
        <li>
          El ojo oculta un botón; el bote de basura elimina un botón creado (solo si está vacío).
        </li>
        <li>
          La flecha de un botón creado lo <b>mueve a otro menú</b> con todo lo que tiene; se aplica de inmediato.
        </li>
        <li>En la portada también se cambia la foto, y en el pie, los correos de contacto.</li>
      </ul>
    ),
  },
  {
    id: 'portada',
    titulo: 'Respaldo, actividad reciente y pendientes',
    contenido: (
      <ul>
        <li>
          <b>Respaldo en Excel</b> (en la portada): descarga un archivo con todas las tablas, una hoja por tabla.
          Guárdalo donde la empresa guarde sus respaldos y revisa en la hoja <b>Índice</b> que ninguna diga «No se
          pudo leer».
        </li>
        <li>
          <b>Actividad reciente</b> (en la portada): los últimos movimientos de todo el sitio, por día, con filtros
          por persona, movimiento y sección; <b>Abrir</b> lleva a la tabla. En la pestaña <b>Publicaciones</b>,
          cada «Publicar Cambios»: quién, cuándo y qué registros se publicaron.
        </li>
        <li>
          <b>Pendientes</b> (en el menú de la Matriz de Riesgos): los pendientes de todos los procesos juntos.
        </li>
      </ul>
    ),
  },
  {
    id: 'usuarios',
    titulo: 'Usuarios (administradores)',
    contenido: (
      <ul>
        <li>
          <b>Agregar usuario:</b> correo, rol y una contraseña inicial que le entregas a la persona por un medio
          privado; ella la cambia después en <b>Mi contraseña</b>.
        </li>
        <li>
          <b>Asignar contraseña</b> si alguien la olvidó; <b>Quitar acceso</b> para que deje de editar (conserva su
          cuenta).
        </li>
        <li>
          Roles: un <b>editor</b> captura, crea y publica; un <b>administrador</b> además administra usuarios.
        </li>
      </ul>
    ),
  },
]

// Guía de uso (solo editores): lo de todos los días, en pasos cortos
function GuiaUso({ onVolver }: Props) {
  return (
    <main className="dashboard guia-uso">
      <Encabezado titulo="Guía de uso" inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />} />
      <p className="guia-uso-intro">
        Cómo hacer lo de todos los días en el sitio. Pulsa un tema para abrirlo.
      </p>
      <div className="guia-uso-temas">
        {TEMAS.map((t) => (
          <details key={t.id} id={`guia-${t.id}`} className="guia-uso-tema">
            <summary>{t.titulo}</summary>
            <div className="guia-uso-contenido">{t.contenido}</div>
          </details>
        ))}
      </div>
    </main>
  )
}

export default GuiaUso
