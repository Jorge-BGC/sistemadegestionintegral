import { useUrlArchivo } from '../../hooks/useUrlArchivo'
import './ImagenGuardada.css'

type Props = {
  bucket: string
  ruta: string
  className?: string
  alt?: string
}

// Una imagen guardada en Storage (iconos de los botones): con su enlace firmado; mientras se pide, nada
function ImagenGuardada({ bucket, ruta, className, alt = '' }: Props) {
  const url = useUrlArchivo(bucket, ruta)
  return url ? (
    <img className={['imagen-guardada', className].filter(Boolean).join(' ')} src={url} alt={alt} />
  ) : null
}

export default ImagenGuardada
