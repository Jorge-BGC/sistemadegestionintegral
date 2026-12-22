// Texto y color de una celda tal como se ve en la tabla: lo usan la búsqueda, los filtros, el orden y la
// exportación a Excel, así funcionan igual en las matrices y en las tablas creadas (calculadas incluidas).

// Lo que no es el valor de la celda: preguntas para el editor ("¿Se materializó?", "¿Cerrar acciones?"),
// botones ("1 vez" junto al contador de recurrencia), íconos y ventanas
const OMITIR = 'label, button, svg, [aria-hidden="true"], [role="dialog"], dialog, input, select, textarea'

// Empiezan renglón: cada elemento de una lista y el detalle bajo un valor ("Automática · ocurrió …")
const RENGLON = 'li, p, small, br'

// Texto visible de un elemento, con un espacio entre sus partes ("1 Extremo", no "1Extremo") y un salto de
// renglón entre los elementos de una lista (en Excel quedan en renglones dentro de la celda)
export function textoDe(el: Element) {
  const partes: string[] = []
  const recorrer = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) {
      partes.push(n.textContent ?? '')
      return
    }
    if (n instanceof Element && n.matches(OMITIR)) return
    if (n instanceof Element && n.matches(RENGLON)) partes.push('\n')
    n.childNodes.forEach(recorrer)
  }
  recorrer(el)
  return partes
    .join(' ')
    .split('\n')
    .map((r) => r.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

// Color de fondo propio de lo que hay en la celda (el número del nivel, una opción con color): "#ff0000"
export function colorDe(td: Element) {
  const conColor = td.querySelector<HTMLElement>('[style*="background"]')
  return conColor ? aHex(getComputedStyle(conColor).backgroundColor) : null
}

function aHex(rgb: string) {
  const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/)
  if (!m || m[4] === '0') return null
  return '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')
}

// Comentario de la celda (data-comentario, p. ej. los de la Matriz de Riesgos): no es su texto; en Excel va como nota
export const notaDe = (td: Element) => td.querySelector('[data-comentario]')?.getAttribute('data-comentario') || null

// Para buscar sin importar mayúsculas ni acentos
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// Sin valor: al final, en cualquier orden
const vacio = (s: string) => s === '' || s === '—'

// Fechas dd/mm/aaaa → aaaammdd para compararlas
const fecha = (s: string) => {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  return m ? `${m[3]}${m[2]}${m[1]}` : null
}

// Número al principio de la celda, como se ve en la tabla (es-MX): "1,234.5", "-15", "3,75" (si así se escribió) o
// "2: Menor". null si la celda no empieza con un número
function numeroDe(s: string) {
  const m = s.trim().match(/^(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:[.,]\d+)?)(?=$|[\s:])/)
  if (!m) return null
  const t = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(m[1]) ? m[1].replace(/,/g, '') : m[1].replace(',', '.')
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

const comparador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

// Compara dos celdas de menor a mayor: números como números ("9" antes que "10", "-15" antes que "3",
// "999" antes que "1,234", "2: Menor" antes que "10: …"), fechas por fecha y texto en orden alfabético. dir: 1
// ascendente, -1 descendente; lo vacío, al final
export function compararCeldas(a: string, b: string, dir: 1 | -1) {
  if (vacio(a) || vacio(b)) return vacio(a) === vacio(b) ? 0 : vacio(a) ? 1 : -1
  const fa = fecha(a)
  const fb = fecha(b)
  const na = numeroDe(a)
  const nb = numeroDe(b)
  // Números (con separador de miles o negativos) por su valor; si empatan, por el texto ("2: Menor" / "2: Moderado")
  const r =
    fa && fb
      ? fa.localeCompare(fb)
      : na !== null && nb !== null && na !== nb
        ? na - nb
        : comparador.compare(a, b)
  return r * dir
}
