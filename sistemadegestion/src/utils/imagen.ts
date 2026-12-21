// Reduce una foto en el navegador antes de subirla: como máximo "ancho" px de ancho, en JPEG, y por debajo de
// "maximo" bytes (baja la calidad poco a poco si hace falta). Así cabe en el bucket (1 MB) y la página carga rápido.
export async function reducirImagen(archivo: File, ancho = 1920, maximo = 1024 * 1024): Promise<File> {
  const mapa = await createImageBitmap(archivo).catch(() => {
    throw new Error('No se pudo leer la imagen. Usa un archivo JPG, PNG o WEBP.')
  })
  const escala = Math.min(1, ancho / mapa.width)
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(mapa.width * escala)
  lienzo.height = Math.round(mapa.height * escala)
  lienzo.getContext('2d')!.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
  mapa.close()

  for (let calidad = 0.85; calidad >= 0.45; calidad -= 0.1) {
    const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/jpeg', calidad))
    if (blob && blob.size <= maximo) {
      const nombre = archivo.name.replace(/\.[^.]*$/, '') || 'portada'
      return new File([blob], `${nombre}.jpg`, { type: 'image/jpeg' })
    }
  }
  throw new Error('La imagen es demasiado pesada aun reducida. Prueba con otra foto.')
}
