// Solo el usuario de un correo (lo que va antes de "@"): "nombre@empresa.com" → "nombre".
// Se usa en todo lo que muestra quién hizo algo, para no exponer el dominio.
export const usuarioDe = (correo: string) => correo.split('@')[0]
