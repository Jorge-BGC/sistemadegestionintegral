import type { Documento } from '../services/documentos'

// Pantallas que muestran un solo archivo (imagen o PDF). Para agregar otro documento: una entrada aquí
// + su migración (tabla y tabla _publicados, bucket y agregarla a la publicación).

// Certificados: cada norma en tres idiomas, todos en la tabla "certificados" (una fila por certificado)
export const NORMAS = {
  iso14001: 'ISO 14001 2015',
  iso9001: 'ISO 9001 2015',
} as const
export const IDIOMAS = {
  en: 'Inglés',
  es: 'Español',
  pt: 'Portugués',
} as const
export type Norma = keyof typeof NORMAS
export type Idioma = keyof typeof IDIOMAS

// Vista del menú de idiomas de una norma (App.tsx)
export const menuNorma = (n: Norma) => `certificados_${n}` as const
export type MenuNorma = ReturnType<typeof menuNorma>

type DocumentoConMenu = Documento & {
  // A dónde regresa el botón "Volver"
  menu: 'inicio' | MenuNorma
}

const certificado = (n: Norma, i: Idioma): DocumentoConMenu => ({
  titulo: `${NORMAS[n]} · ${IDIOMAS[i]}`,
  tabla: 'certificados',
  bucket: 'certificados',
  fila: { clave: `${n}_${i}` },
  menu: menuNorma(n),
})

export const claveCertificado = (n: Norma, i: Idioma) => `cert_${n}_${i}` as const
type ClaveCertificado = ReturnType<typeof claveCertificado>

const CERTIFICADOS = Object.fromEntries(
  (Object.keys(NORMAS) as Norma[]).flatMap((n) =>
    (Object.keys(IDIOMAS) as Idioma[]).map((i) => [claveCertificado(n, i), certificado(n, i)]),
  ),
) as Record<ClaveCertificado, DocumentoConMenu>

export const DOCUMENTOS = {
  politica: { titulo: 'Política Integral', tabla: 'politica_integral', bucket: 'politica-integral', menu: 'inicio' },
  mision: { titulo: 'Misión, Visión y Valores', tabla: 'mision_vision_valores', bucket: 'mision-vision-valores', menu: 'inicio' },
  partes: { titulo: 'Partes Interesadas', tabla: 'partes_interesadas', bucket: 'partes-interesadas', menu: 'inicio' },
  ...CERTIFICADOS,
} satisfies Record<string, DocumentoConMenu>

export type ClaveDocumento = keyof typeof DOCUMENTOS

// Los que van como botón directo en la portada (los certificados van dentro de "Certificados")
export const DOCUMENTOS_PORTADA: ClaveDocumento[] = ['politica', 'mision', 'partes']
