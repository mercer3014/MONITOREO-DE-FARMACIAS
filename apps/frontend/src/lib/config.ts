/**
 * Configuración común del sitio. Las variables sin prefijo NEXT_PUBLIC_ solo
 * existen en el servidor.
 */

export const NOMBRE_SITIO = "Monitoreo de Farmacias";
export const NOMBRE_COMPLETO = "Monitoreo de Farmacias de Santa Cruz de la Sierra";
export const INSTITUTO = "Instituto de Investigación IIES JOM";

/** Centro de Santa Cruz de la Sierra (Plaza 24 de Septiembre). */
export const CENTRO_CIUDAD = { latitud: -17.7833, longitud: -63.1821 } as const;
export const ZOOM_INICIAL = 12;

/** Origen de la API para las peticiones hechas desde el servidor. */
export function urlApiInterna(): string {
  // `||` y no `??`: una variable declarada pero vacía también usa el valor local.
  return (process.env.API_INTERNAL_URL || "http://localhost:3010").replace(/\/+$/, "");
}

/** Origen público del sitio, para las direcciones absolutas de los metadatos. */
export function urlSitio(): string {
  // SITIO_URL lo define el despliegue propio (VPS); VERCEL_* solo existe en Vercel.
  if (process.env.SITIO_URL) return process.env.SITIO_URL.replace(/\/+$/, "");
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return dominio ? `https://${dominio}` : "http://localhost:5180";
}
