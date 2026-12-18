import './PantallaCarga.css'

// Mientras se sabe quién entra y qué botones se ven (sesión, orden, ocultos y botones creados): así no aparece un
// momento lo que después se oculta
function PantallaCarga() {
  return (
    <main className="pantalla-carga" aria-busy="true">
      <span className="pantalla-carga-giro" aria-hidden="true" />
      <p role="status">Cargando…</p>
    </main>
  )
}

export default PantallaCarga
