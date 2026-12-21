// Lee las tablas de un archivo de Excel (.xlsx, cada hoja), de un .csv o de lo que se pega desde Excel, sin
// bibliotecas: devuelve los renglones de cada hoja como texto. En un .xlsx los números y las fechas llegan como el número que
// guarda Excel (una fecha es un número de días; quien la usa sabe si la columna es de fecha).

export type Renglones = string[][]
export type Hoja = { nombre: string; renglones: Renglones }

// Lo pegado desde Excel va separado por tabuladores; un .csv, por comas o punto y coma
export function leerTexto(texto: string): Renglones {
  const limpio = texto.replace(/^\uFEFF/, '')
  const primera = limpio.split(/\r?\n/, 1)[0] ?? ''
  const cuenta = (c: string) => primera.split(c).length - 1
  const separador = cuenta('\t') > 0 ? '\t' : cuenta(';') > cuenta(',') ? ';' : ','
  const renglones: Renglones = []
  let renglon: string[] = []
  let celda = ''
  let comillas = false
  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i]
    if (comillas) {
      if (c === '"' && limpio[i + 1] === '"') {
        celda += '"'
        i++
      } else if (c === '"') comillas = false
      else celda += c
    } else if (c === '"' && celda === '') comillas = true
    else if (c === separador) {
      renglon.push(celda)
      celda = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpio[i + 1] === '\n') i++
      renglon.push(celda)
      renglones.push(renglon)
      renglon = []
      celda = ''
    } else celda += c
  }
  if (celda !== '' || renglon.length) {
    renglon.push(celda)
    renglones.push(renglon)
  }
  return renglones
}

export async function leerArchivo(archivo: File): Promise<Hoja[]> {
  if (/\.(csv|txt|tsv)$/i.test(archivo.name)) return [{ nombre: archivo.name, renglones: leerTexto(await archivo.text()) }]
  if (!/\.xlsx$/i.test(archivo.name)) throw new Error('elige un archivo de Excel (.xlsx) o .csv')
  return leerXlsx(new Uint8Array(await archivo.arrayBuffer()))
}

// ── .xlsx: un .zip con XML

async function leerXlsx(datos: Uint8Array): Promise<Hoja[]> {
  const archivos = await descomprimir(datos)
  const xml = (ruta: string) => {
    const texto = archivos.get(ruta)
    return texto === undefined ? null : new DOMParser().parseFromString(texto, 'application/xml')
  }
  const todos = (doc: Document | Element, nombre: string) => [...doc.getElementsByTagNameNS('*', nombre)]

  // Las hojas del libro en su orden, cada una con su archivo
  const libro = xml('xl/workbook.xml')
  if (!libro) throw new Error('el archivo no parece de Excel')
  const relaciones = todos(xml('xl/_rels/workbook.xml.rels') ?? libro, 'Relationship')
  // Textos compartidos (Excel guarda cada texto una vez y las celdas apuntan a él)
  const textos = xml('xl/sharedStrings.xml')
  const compartidos = textos
    ? todos(textos, 'si').map((si) =>
        todos(si, 't')
          .filter((t) => t.parentElement?.localName !== 'rPh')
          .map((t) => t.textContent ?? '')
          .join(''),
      )
    : []
  const hojas = todos(libro, 'sheet').flatMap((hoja, i) => {
    const id = hoja.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
    const destino = (
      relaciones.find((r) => r.getAttribute('Id') === id)?.getAttribute('Target') ?? `worksheets/sheet${i + 1}.xml`
    ).replace(/^\/?(xl\/)?/, '')
    const doc = xml(`xl/${destino}`)
    return doc ? [{ nombre: hoja.getAttribute('name') ?? `Hoja ${i + 1}`, renglones: renglonesDe(doc, compartidos) }] : []
  })
  if (!hojas.length) throw new Error('el archivo no tiene hojas')
  return hojas
}

function renglonesDe(doc: Document, compartidos: string[]): Renglones {
  const todos = (d: Document | Element, nombre: string) => [...d.getElementsByTagNameNS('*', nombre)]

  const renglones: Renglones = []
  for (const row of todos(doc, 'row')) {
    const n = Number(row.getAttribute('r') ?? renglones.length + 1) - 1
    const renglon: string[] = []
    let siguiente = 0
    for (const c of todos(row, 'c')) {
      const ref = c.getAttribute('r')
      const col = ref ? columna(ref) : siguiente
      siguiente = col + 1
      const tipo = c.getAttribute('t')
      const v = todos(c, 'v')[0]?.textContent ?? ''
      renglon[col] =
        tipo === 's'
          ? (compartidos[Number(v)] ?? '')
          : tipo === 'inlineStr'
            ? todos(c, 't')
                .map((t) => t.textContent ?? '')
                .join('')
            : tipo === 'b'
              ? v === '1'
                ? 'Sí'
                : 'No'
              : tipo === 'e'
                ? ''
                : v
    }
    renglones[n] = Array.from(renglon, (x) => x ?? '')
  }
  return Array.from(renglones, (r) => r ?? [])
}

// "AB12" → 27
function columna(ref: string) {
  let n = 0
  for (const ch of ref.replace(/\d+$/, '')) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

// Archivos del .zip (solo los .xml y .rels, como texto)
async function descomprimir(datos: Uint8Array) {
  const vista = new DataView(datos.buffer, datos.byteOffset, datos.byteLength)
  // Fin del directorio central: se busca desde el final
  let fin = -1
  for (let i = datos.length - 22; i >= Math.max(0, datos.length - 65557); i--) {
    if (vista.getUint32(i, true) === 0x06054b50) {
      fin = i
      break
    }
  }
  if (fin < 0) throw new Error('el archivo no es un .xlsx válido')
  const total = vista.getUint16(fin + 10, true)
  let p = vista.getUint32(fin + 16, true)
  const archivos = new Map<string, string>()
  const texto = new TextDecoder()
  for (let k = 0; k < total; k++) {
    if (vista.getUint32(p, true) !== 0x02014b50) break
    const metodo = vista.getUint16(p + 10, true)
    const comprimido = vista.getUint32(p + 20, true)
    const largoNombre = vista.getUint16(p + 28, true)
    const largoExtra = vista.getUint16(p + 30, true)
    const largoComentario = vista.getUint16(p + 32, true)
    const local = vista.getUint32(p + 42, true)
    const nombre = texto.decode(datos.subarray(p + 46, p + 46 + largoNombre))
    p += 46 + largoNombre + largoExtra + largoComentario
    if (!/\.(xml|rels)$/.test(nombre)) continue
    const inicio = local + 30 + vista.getUint16(local + 26, true) + vista.getUint16(local + 28, true)
    const bytes = datos.subarray(inicio, inicio + comprimido)
    if (metodo === 0) archivos.set(nombre, texto.decode(bytes))
    else if (metodo === 8) archivos.set(nombre, await inflar(bytes))
    else throw new Error('el archivo usa una compresión que no se puede leer')
  }
  return archivos
}

async function inflar(bytes: Uint8Array) {
  const flujo = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(flujo).text()
}
