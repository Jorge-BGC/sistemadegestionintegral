// Enlaces del sitio hermano en SharePoint y contactos del pie de página

// Inicio del sitio de SharePoint "Documentos ISO México" (pide la cuenta de Microsoft de la empresa)
export const SHAREPOINT_URL = 'https://styropek.sharepoint.com/teams/DocumentosISOMexico/SitePages/SCHome.aspx'

// Asunto con el que se abre el correo desde el pie
const ASUNTO = 'Consulta del Sistema de Gestión Integral'
export const enlaceCorreo = (correo: string) => `mailto:${correo}?subject=${encodeURIComponent(ASUNTO)}`

// Los mismos botones de contacto que el SharePoint. El correo se cambia en el Modo editor (tabla contactos_sitio,
// 20261221000000); el de aquí solo se usa si no se pudo leer la base (o la migración aún no se aplica)
export type ClaveContacto = 'calidad' | 'mash'
export const CONTACTOS: { clave: ClaveContacto; nombre: string; correo: string }[] = [
  { clave: 'calidad', nombre: 'Gestión de Calidad', correo: 'becariogestion.calidad@styropek.com' },
  { clave: 'mash', nombre: 'MASH', correo: 'becariogestion.calidad@styropek.com' },
]
