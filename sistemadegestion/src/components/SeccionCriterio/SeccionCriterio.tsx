import type { ReactNode } from 'react'
import './SeccionCriterio.css'

type Props = {
  titulo: string
  descripcion?: ReactNode
  // Resalta la tarjeta mientras la pantalla está en edición
  editando: boolean
  children: ReactNode
}

// Tarjeta de un criterio de evaluación (matriz, niveles, regla automática, escala). La edición y el guardado
// son de toda la pantalla: los cambios de una parte (p. ej. agregar un nivel a una escala) afectan a otras.
function SeccionCriterio({ titulo, descripcion, editando, children }: Props) {
  return (
    <section className={editando ? 'seccion-criterio editando' : 'seccion-criterio'}>
      <header className="seccion-criterio-encabezado">
        <h2>{titulo}</h2>
        {descripcion && <p>{descripcion}</p>}
      </header>
      {children}
    </section>
  )
}

export default SeccionCriterio
