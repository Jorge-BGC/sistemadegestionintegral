import './Icono.css'

const iconos = {
  mas: <path d="M12 5v14M5 12h14" />,
  editar: <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />,
  borrar: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  ocultar: (
    <path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-2.7 3.3M6.6 7.6A16 16 0 0 0 3 12s4 6 9 6a9.4 9.4 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  ),
  guardar: <path d="M5 12l5 5L20 7" />,
  cancelar: <path d="M6 6l12 12M18 6L6 18" />,
  atras: <path d="M15 6l-6 6 6 6" />,
  arriba: <path d="M12 19V5M6 11l6-6 6 6" />,
  info: <path d="M12 11v7M12 6h.01" />,
  calendario: <path d="M7 3v4M17 3v4M4 10h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />,
  lista: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  grafica: <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />,
  reloj: <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
  // Enlace que abre otro sitio en una pestaña nueva
  externo: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  correo: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  // Asa de arrastre: seis puntos
  arrastrar: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />,
}

export type NombreIcono = keyof typeof iconos

function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg className="icono-svg" viewBox="0 0 24 24" aria-hidden="true">
      {iconos[nombre]}
    </svg>
  )
}

export default Icono
