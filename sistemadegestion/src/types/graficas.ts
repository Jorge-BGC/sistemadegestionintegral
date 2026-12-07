// Tipos compartidos por las gráficas de la Información Visual (riesgos, oportunidades y aspectos)

// Una categoría con nombre: un nivel ("extremo" / "Extremo"), un estado, un tipo…
export type Categoria = {
  clave: string
  etiqueta: string
}

// Categoría con su color (variable CSS como "--estado-bien", o un color como "#ff0000") y cuántos registros tiene
export type Segmento = Categoria & {
  color: string
  valor: number
}

// Nivel de resultado de una sección (viene de su tabla de rangos: nombre, color y si es destacado)
export type NivelGrafica = Categoria & {
  color: string
  destacado: boolean
}
