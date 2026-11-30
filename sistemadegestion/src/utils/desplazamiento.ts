// Transición al desplazarse: suave, salvo que el usuario pidió menos movimiento en su sistema
export const desplazamiento = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
