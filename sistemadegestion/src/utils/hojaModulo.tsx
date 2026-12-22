import type { Modulo, Registro } from '../types/registros'
import { colorDe, notaDe, textoDe } from './textoCelda'
import type { HojaXlsx } from './xlsx'

// Hoja de Excel de una tabla completa sin abrirla en pantalla (para el respaldo): lee sus registros y catálogos y
// dibuja sus celdas fuera de la vista, igual que en la tabla, para tomar el mismo texto y color que "Exportar a
// Excel". Los comentarios de una celda (data-comentario, p. ej. los de la Matriz de Riesgos) van como nota de Excel.
// publicados: false = el borrador (lo que ve el editor).
export async function hojaDeModulo<R extends Registro, I, B, C>(
  modulo: Modulo<R, I, B, C>,
  nombre: string,
  titulo: string,
  subtitulo: string,
  publicados = false,
): Promise<HojaXlsx> {
  const [cat, registros, { renderToStaticMarkup }] = await Promise.all([
    modulo.cargarCatalogos(publicados),
    modulo.listar(publicados),
    // Solo se descarga al pedir un respaldo
    import('react-dom/server'),
  ])
  const columnas = modulo.grupos.flatMap((g) => g.columnas)
  const ctx = { editable: false, recargar: () => {} }
  const html = renderToStaticMarkup(
    <table className="matriz">
      <tbody>
        {registros.map((r) => (
          <tr key={r.id}>
            {columnas.map((c) => (
              <td key={c.titulo} className={c.className}>
                {c.ver(r, cat, ctx)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>,
  )

  // En la página (sin verse) para que los colores salgan de los mismos estilos que en pantalla
  const caja = document.createElement('div')
  caja.setAttribute('aria-hidden', 'true')
  caja.style.cssText = 'position:absolute;left:-100000px;top:0;width:2000px;visibility:hidden;pointer-events:none'
  caja.innerHTML = html
  document.body.append(caja)
  try {
    const filas = [...caja.querySelectorAll('tbody tr')].map((tr) =>
      [...(tr as HTMLTableRowElement).cells].map((td) => ({
        texto: textoDe(td),
        fondo: colorDe(td),
        nota: notaDe(td),
      })),
    )
    const conGrupos = modulo.grupos.some((g) => g.titulo)
    return {
      nombre,
      titulo,
      subtitulo: `${subtitulo} · ${filas.length === 1 ? '1 registro' : `${filas.length} registros`}`,
      grupos: conGrupos ? modulo.grupos.map((g) => ({ titulo: g.titulo, columnas: g.columnas.length })) : [],
      columnas: columnas.map((c) => c.titulo),
      filas,
    }
  } finally {
    caja.remove()
  }
}
