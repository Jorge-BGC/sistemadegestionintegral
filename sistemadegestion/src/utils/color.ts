// Texto legible sobre un fondo de color: casi negro sobre colores claros y blanco sobre oscuros
// (luminancia relativa WCAG)
export function textoSobre(hex: string) {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminancia = 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
  // Punto donde el contraste con blanco y con #111 es igual
  return luminancia > 0.18 ? '#111111' : '#ffffff'
}

// Estilo de un botón con color propio; sin color, el del tema (verde corporativo)
export const estiloColor = (color: string | null) =>
  color ? { background: color, color: textoSobre(color) } : undefined
