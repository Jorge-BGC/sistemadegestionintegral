// Archivo de Excel (.xlsx), con una o varias hojas, sin bibliotecas: título, encabezados agrupados, filas con el color de
// cada celda, bordes, filtros en los títulos, títulos y primera columna fijos y notas en las celdas (el triángulo rojo
// de Excel). Un .xlsx es un .zip de XML.

// nota: comentario de la celda (p. ej. los de la Matriz de Riesgos); en Excel se ve al pasar el puntero
export type CeldaXlsx = { texto: string; fondo?: string | null; nota?: string | null }

export type HojaXlsx = {
  nombre: string
  titulo: string
  subtitulo: string
  // Encabezados agrupados (con cuántas columnas abarca cada uno); vacío = sin fila de grupos
  grupos: { titulo: string; columnas: number }[]
  columnas: string[]
  filas: CeldaXlsx[][]
}

// Sin caracteres de control (Excel no abre el archivo si los hay), salvo tabulador y saltos de línea
const sinControl = (s: string) =>
  [...s].filter((c) => c.charCodeAt(0) >= 32 || c === '\t' || c === '\n' || c === '\r').join('')

const escapar = (s: string) =>
  sinControl(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// 0 → "A", 26 → "AA"
function letra(i: number) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

// Estilos: cada combinación de letra, relleno, borde y formato (fecha o no) es un estilo de celda
function estilos() {
  const rellenos = new Map<string, number>()
  const xf = new Map<string, number>()
  const lista: string[] = []
  // fuente: 0 normal, 1 negrita, 2 título; borde: 0 sin, 1 fino
  const de = (fuente: 0 | 1 | 2, fondo: string | null, borde: 0 | 1, centro = false, fecha = false) => {
    let relleno = 0
    if (fondo) {
      const color = fondo.replace('#', '').toUpperCase()
      if (!rellenos.has(color)) rellenos.set(color, rellenos.size + 2)
      relleno = rellenos.get(color)!
    }
    const clave = `${fuente}|${relleno}|${borde}|${centro}|${fecha}`
    if (!xf.has(clave)) {
      xf.set(clave, lista.length + 1)
      lista.push(
        `<xf numFmtId="${fecha ? FORMATO_FECHA : 0}" fontId="${fuente}" fillId="${relleno}" borderId="${borde}"${fecha ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"${centro ? ' horizontal="center"' : ''}/></xf>`,
      )
    }
    return xf.get(clave)!
  }
  const xml = () =>
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="${FORMATO_FECHA}" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="3"><font><sz val="10"/><name val="Segoe UI"/></font><font><b/><sz val="10"/><name val="Segoe UI"/></font><font><b/><sz val="14"/><name val="Segoe UI"/></font></fonts>
<fills count="${rellenos.size + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${[
      ...rellenos.keys(),
    ]
      .map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`)
      .join('')}</fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC8C6C4"/></left><right style="thin"><color rgb="FFC8C6C4"/></right><top style="thin"><color rgb="FFC8C6C4"/></top><bottom style="thin"><color rgb="FFC8C6C4"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${lista.length + 1}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${lista.join('')}</cellXfs>
</styleSheet>`
  return { de, xml }
}

// Renglón más largo de un texto (las listas van en varios renglones dentro de la celda)
const largo = (s: string) => Math.max(0, ...s.split('\n').map((r) => r.length))

// Formato propio de fecha (los menores a 164 son los de Excel)
const FORMATO_FECHA = 164

// Lo que se guarda como número o fecha de Excel (para ordenar, filtrar y sumar en Excel) y no como texto:
//  · números como los muestra el sitio ("12", "-3", "1,234.5": es-MX, coma para miles y punto decimal); con un cero
//    a la izquierda (un folio "00123") se queda como texto, para no perderlo
//  · fechas dd/mm/aaaa (en Excel, días desde el 30/12/1899)
function valorDe(texto: string): { numero: number; fecha: boolean } | null {
  if (texto.length < 16 && /^-?(0|[1-9]\d{0,2}(,\d{3})+|[1-9]\d*)(\.\d+)?$/.test(texto))
    return { numero: Number(texto.replace(/,/g, '')), fecha: false }
  const f = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!f) return null
  const [dia, mes, anio] = [Number(f[1]), Number(f[2]), Number(f[3])]
  const ms = Date.UTC(anio, mes - 1, dia)
  const valida = new Date(ms).getUTCDate() === dia && new Date(ms).getUTCMonth() === mes - 1
  return valida ? { numero: (ms - Date.UTC(1899, 11, 30)) / 86400000, fecha: true } : null
}

// Notas de una hoja: el XML de los comentarios y el dibujo (VML) con que Excel muestra cada uno. idHoja: número de
// la hoja (desde 1), para que los ids de los dibujos no se repitan entre hojas
type Nota = { fila: number; col: number; texto: string }

function notasXml(notas: Nota[], idHoja: number) {
  const comentarios = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<comments xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><authors><author>Sistema de Gestión Integral</author></authors><commentList>${notas
    .map(
      (n) =>
        `<comment ref="${letra(n.col)}${n.fila}" authorId="0"><text><r><rPr><sz val="9"/><rFont val="Segoe UI"/></rPr><t xml:space="preserve">${escapar(n.texto)}</t></r></text></comment>`,
    )
    .join('')}</commentList></comments>`
  // Recuadro amarillo a la derecha de la celda, oculto hasta pasar el puntero (alto según el largo del texto)
  const dibujo = `<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<o:shapelayout v:ext="edit"><o:idmap v:ext="edit" data="${idHoja}"/></o:shapelayout>
<v:shapetype id="_x0000_t202" coordsize="21600,21600" o:spt="202" path="m,l,21600r21600,l21600,xe"><v:stroke joinstyle="miter"/><v:path gradientshapeok="t" o:connecttype="rect"/></v:shapetype>
${notas
    .map((n, i) => {
      const alto = Math.min(12, 3 + Math.ceil(n.texto.length / 45))
      return `<v:shape id="_x0000_s${idHoja * 1024 + i + 1}" type="#_x0000_t202" style="position:absolute;margin-left:80pt;margin-top:2pt;width:200pt;height:${alto * 12}pt;z-index:${i + 1};visibility:hidden" fillcolor="#ffffe1" o:insetmode="auto"><v:fill color2="#ffffe1"/><v:shadow on="t" color="black" obscured="t"/><v:path o:connecttype="none"/><v:textbox style="mso-direction-alt:auto"><div style="text-align:left"></div></v:textbox><x:ClientData ObjectType="Note"><x:MoveWithCells/><x:SizeWithCells/><x:Anchor>${n.col + 1}, 15, ${n.fila - 1}, 2, ${n.col + 4}, 15, ${n.fila - 1 + alto}, 2</x:Anchor><x:AutoFill>False</x:AutoFill><x:Row>${n.fila - 1}</x:Row><x:Column>${n.col}</x:Column></x:ClientData></v:shape>`
    })
    .join('\n')}
</xml>`
  return { comentarios, dibujo }
}

function hojaXml(h: HojaXlsx, e: ReturnType<typeof estilos>) {
  const n = h.columnas.length
  const filas: string[] = []
  const unir: string[] = []
  const notas: Nota[] = []
  let fila = 0
  // Texto (títulos): siempre como texto
  const celda = (col: number, texto: string, estilo: number) => {
    const ref = `${letra(col)}${fila}`
    if (texto === '') return `<c r="${ref}" s="${estilo}"/>`
    return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escapar(texto)}</t></is></c>`
  }
  const agregar = (celdas: string[], alto?: number) =>
    filas.push(`<row r="${fila}"${alto ? ` ht="${alto}" customHeight="1"` : ''}>${celdas.join('')}</row>`)

  fila++
  agregar([celda(0, h.titulo, e.de(2, null, 0))], 24)
  fila++
  agregar([celda(0, h.subtitulo, e.de(0, null, 0))])
  fila++

  const encabezado = e.de(1, '#F3F2F1', 1, true)
  if (h.grupos.length) {
    fila++
    let col = 0
    const celdas: string[] = []
    for (const g of h.grupos) {
      for (let i = 0; i < g.columnas; i++) celdas.push(celda(col + i, i === 0 ? g.titulo : '', encabezado))
      if (g.columnas > 1) unir.push(`${letra(col)}${fila}:${letra(col + g.columnas - 1)}${fila}`)
      col += g.columnas
    }
    agregar(celdas)
  }
  fila++
  const filaTitulos = fila
  agregar(h.columnas.map((t, i) => celda(i, t, e.de(1, '#FAF9F8', 1, true))))
  for (const f of h.filas) {
    fila++
    f.forEach((c, col) => {
      if (c.nota?.trim()) notas.push({ fila, col, texto: c.nota.trim() })
    })
    agregar(
      f.map((c, i) => {
        const v = valorDe(c.texto)
        if (!v) return celda(i, c.texto, e.de(0, c.fondo ?? null, 1, !!c.fondo))
        const estilo = e.de(0, c.fondo ?? null, 1, !!c.fondo || v.fecha, v.fecha)
        return `<c r="${letra(i)}${fila}" s="${estilo}"><v>${v.numero}</v></c>`
      }),
    )
  }
  const ultima = Math.max(fila, filaTitulos)

  // Ancho de cada columna según su texto más largo (entre 6 y 50 caracteres)
  const anchos = h.columnas.map((t, i) =>
    Math.min(50, Math.max(6, t.length + 2, ...h.filas.map((f) => Math.min(60, largo(f[i]?.texto ?? '') * 0.9 + 2)))),
  )
  const rango = `A${filaTitulos}:${letra(n - 1)}${ultima}`
  return {
    rango,
    notas,
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="${filaTitulos}" topLeftCell="B${filaTitulos + 1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>
<cols>${anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a.toFixed(1)}" customWidth="1"/>`).join('')}</cols>
<sheetData>${filas.join('')}</sheetData>
<autoFilter ref="${rango}"/>
${unir.length ? `<mergeCells count="${unir.length}">${unir.map((u) => `<mergeCell ref="${u}"/>`).join('')}</mergeCells>` : ''}
<pageSetup orientation="landscape"/>
${notas.length ? '<legacyDrawing r:id="rId2"/>' : ''}
</worksheet>`,
  }
}

// Nombre de hoja válido para Excel (sin [ ] : * ? / \, máx. 31) y distinto de los anteriores
function nombreHoja(nombre: string, usados: Set<string>) {
  const base = (nombre.replace(/[[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').trim() || 'Hoja').slice(0, 31).trim()
  let n = base
  for (let i = 2; usados.has(n.toLowerCase()); i++) n = `${base.slice(0, 31 - ` (${i})`.length).trim()} (${i})`
  usados.add(n.toLowerCase())
  return n
}

// Los nombres que tendrán las hojas de un libro (válidos y sin repetirse: "Riesgos (2)"), en orden
export function nombresHojas(nombres: string[]) {
  const usados = new Set<string>()
  return nombres.map((n) => nombreHoja(n, usados))
}

// Un libro con una hoja por tabla (el nombre de cada hoja sale de su "nombre", como en nombresHojas)
export function crearLibro(hojas: HojaXlsx[]): Blob {
  const e = estilos()
  const nombres = nombresHojas(hojas.map((h) => h.nombre))
  const listas = hojas.map((h, i) => ({ nombre: nombres[i], ...hojaXml(h, e) }))
  // Hojas con notas: sus comentarios, su dibujo y la relación de la hoja con ambos
  const conNotas = listas.flatMap((h, i) => (h.notas.length ? [{ i: i + 1, ...notasXml(h.notas, i + 1) }] : []))
  const absoluto = (rango: string) => rango.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')
  const archivos: [string, string][] = [
    [
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${listas
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join('')}${conNotas
        .map(
          (h) =>
            `<Override PartName="/xl/comments${h.i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.comments+xml"/>`,
        )
        .join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    ],
    [
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${listas
        .map((h, i) => `<sheet name="${escapar(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join('')}</sheets><definedNames>${listas
        .map(
          (h, i) =>
            `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${escapar(h.nombre.replace(/'/g, "''"))}'!${absoluto(h.rango)}</definedName>`,
        )
        .join('')}</definedNames></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${listas
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join('')}<Relationship Id="rId${listas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ...listas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, h.xml]),
    ...conNotas.flatMap((h): [string, string][] => [
      [
        `xl/worksheets/_rels/sheet${h.i}.xml.rels`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="../comments${h.i}.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/vmlDrawing" Target="../drawings/vmlDrawing${h.i}.vml"/></Relationships>`,
      ],
      [`xl/comments${h.i}.xml`, h.comentarios],
      [`xl/drawings/vmlDrawing${h.i}.vml`, h.dibujo],
    ]),
    // Los estilos al final: las hojas los fueron registrando
    ['xl/styles.xml', e.xml()],
  ]
  return new Blob([zip(archivos)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

// Un libro con una sola hoja
export const crearXlsx = (h: HojaXlsx) => crearLibro([h])

// ── .zip sin compresión (suficiente para unas cuantas decenas de KB de texto)

const TABLA_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(datos: Uint8Array) {
  let c = 0xffffffff
  for (const b of datos) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zip(archivos: [string, string][]) {
  const cod = new TextEncoder()
  const partes: Uint8Array[] = []
  const central: Uint8Array[] = []
  let desplazamiento = 0
  for (const [nombre, texto] of archivos) {
    const n = cod.encode(nombre)
    const d = cod.encode(texto)
    const crc = crc32(d)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true) // nombres en UTF-8
    local.setUint32(14, crc, true)
    local.setUint32(18, d.length, true)
    local.setUint32(22, d.length, true)
    local.setUint16(26, n.length, true)
    partes.push(new Uint8Array(local.buffer), n, d)

    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true)
    c.setUint16(4, 20, true)
    c.setUint16(6, 20, true)
    c.setUint16(8, 0x0800, true)
    c.setUint32(16, crc, true)
    c.setUint32(20, d.length, true)
    c.setUint32(24, d.length, true)
    c.setUint16(28, n.length, true)
    c.setUint32(42, desplazamiento, true)
    central.push(new Uint8Array(c.buffer), n)
    desplazamiento += 30 + n.length + d.length
  }
  const tamCentral = central.reduce((s, p) => s + p.length, 0)
  const fin = new DataView(new ArrayBuffer(22))
  fin.setUint32(0, 0x06054b50, true)
  fin.setUint16(8, archivos.length, true)
  fin.setUint16(10, archivos.length, true)
  fin.setUint32(12, tamCentral, true)
  fin.setUint32(16, desplazamiento, true)
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)]
  const salida = new Uint8Array(todo.reduce((s, p) => s + p.length, 0))
  let i = 0
  for (const p of todo) {
    salida.set(p, i)
    i += p.length
  }
  return salida
}

// Descarga un archivo generado en el navegador
export function descargar(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
