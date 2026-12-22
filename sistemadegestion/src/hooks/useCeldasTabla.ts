import { useLayoutEffect, useRef, useState } from 'react'
import { colorDe, notaDe, textoDe } from '../utils/textoCelda'

// Lo que se ve en cada celda de una fila: texto (buscar, ordenar, exportar), valor para filtrar y color; y su comentario
// (solo para Exportar a Excel, como nota de la celda: no cuenta para buscar ni filtrar)
// niveles: la celda muestra un nivel con color (siempre se puede filtrar por ella)
export type CeldasFila = {
  textos: string[]
  filtros: string[]
  colores: (string | null)[]
  niveles: boolean[]
  notas: (string | null)[]
}

// Valor para filtrar: en una celda de nivel, solo el nombre del nivel ("Extremo", no "1 Extremo: Es necesario…"),
// para que todos los del mismo nivel queden juntos; en un valor automático, sin el detalle de debajo
function filtroDe(td: Element) {
  const nombre = td.querySelector('.nivel-celda > span:not(.nivel)')
  if (nombre) return textoDe(nombre).split(':')[0].trim()
  // Valor automático ("5: Casi Seguro" con "Automática · ocurrió …" debajo): solo el valor
  const automatico = td.querySelector('.valor-automatico > span')
  return textoDe(automatico ?? td)
}

// Lee de la tabla ya dibujada el texto de cada celda (filas con data-id; las primeras "columnas" celdas, sin la
// de acciones). Así la búsqueda, los filtros, el orden y Excel usan exactamente lo que se ve, también en las
// columnas calculadas y en las tablas creadas. Solo vuelve a dibujar si algo cambió.
export function useCeldasTabla(columnas: number) {
  const cuerpo = useRef<HTMLTableSectionElement>(null)
  const [celdas, setCeldas] = useState<Map<number, CeldasFila>>(() => new Map())
  const anterior = useRef<{ firma: string; celdas: Map<number, CeldasFila> }>({ firma: '', celdas: new Map() })

  // Sin dependencias a propósito: lo que muestra la tabla depende de todo (registros, catálogos, columnas); se lee
  // después de cada dibujo y solo se guarda si cambió (la firma evita un ciclo)
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const tbody = cuerpo.current
    if (!tbody) return
    // La fila que se está editando no se puede leer: conserva lo último que mostró (no se mueve de lugar)
    const nuevas = new Map(anterior.current.celdas)
    for (const tr of tbody.querySelectorAll<HTMLTableRowElement>('tr[data-id]')) {
      const tds = [...tr.cells].slice(0, columnas)
      nuevas.set(Number(tr.dataset.id), {
        textos: tds.map(textoDe),
        filtros: tds.map(filtroDe),
        colores: tds.map(colorDe),
        niveles: tds.map((td) => td.querySelector('.nivel') !== null),
        notas: tds.map(notaDe),
      })
    }
    const firma = JSON.stringify([...nuevas])
    if (firma === anterior.current.firma) return
    anterior.current = { firma, celdas: nuevas }
    setCeldas(nuevas)
  })

  return { cuerpo, celdas }
}
