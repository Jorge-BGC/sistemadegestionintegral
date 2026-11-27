export function formatoFecha(iso: string | null) {
  if (!iso) return 'NA'
  const [anio, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${anio}`
}

// Misma fecha un año después ("2026-11-26" → "2027-11-26"); el 29/02 pasa al 28/02,
// igual que en la base de datos (fecha + interval '1 year'). '' si no hay fecha.
export function unAnioDespues(iso: string) {
  if (!iso) return ''
  const [anio, mes, dia] = iso.split('-')
  const siguiente = Number(anio) + 1
  const bisiesto = (siguiente % 4 === 0 && siguiente % 100 !== 0) || siguiente % 400 === 0
  const d = mes === '02' && dia === '29' && !bisiesto ? '28' : dia
  return `${String(siguiente).padStart(4, '0')}-${mes}-${d}`
}
