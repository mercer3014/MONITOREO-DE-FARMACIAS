/**
 * Cliente de la API pública de farmacias (solo servidor).
 * Contrato: tipos de `@farmacia/shared`. La respuesta se valida antes de usarla.
 */
import "server-only";
import { TIPOS_CAMPO, type ColeccionFarmacias, type FarmaciaPublica } from "@farmacia/shared";
import { cache } from "react";
import { z } from "zod";
import { ErrorDeApi, pedirApi, permiteRespaldo } from "@/lib/api-cliente";

const propiedades = {
  codigo: z.string(),
  nombre: z.string().nullable(),
  direccion: z.string().nullable(),
  nivelRiesgo: z
    .object({ codigo: z.string(), nombre: z.string(), color: z.string() })
    .nullable(),
  caracteristicas: z.array(
    z.object({ codigo: z.string(), nombre: z.string(), valor: z.boolean().nullable() }),
  ),
  campos: z
    .array(
      z.object({
        codigo: z.string(),
        etiqueta: z.string(),
        tipo: z.enum(TIPOS_CAMPO),
        valor: z.string(),
      }),
    )
    .nullish()
    .transform((valor) => valor ?? []),
  actualizadoEn: z.string(),
};

const esquemaFarmacia: z.ZodType<FarmaciaPublica> = z.object({
  ...propiedades,
  latitud: z.number(),
  longitud: z.number(),
});

const esquemaColeccion: z.ZodType<ColeccionFarmacias> = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(
    z.object({
      type: z.literal("Feature"),
      geometry: z.object({
        type: z.literal("Point"),
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z.object(propiedades),
    }),
  ),
});

/** Formato de los códigos (F-001). Evita enviar a la API cualquier texto de la URL. */
export function esCodigoValido(codigo: string): boolean {
  return /^[A-Za-z0-9-]{1,20}$/.test(codigo);
}

export const obtenerColeccion = cache(async (): Promise<ColeccionFarmacias> => {
  try {
    return esquemaColeccion.parse(await pedirApi("/publico/farmacias"));
  } catch (error) {
    // RESPALDO-DEV: quitar cuando el backend esté listo
    if (process.env.NODE_ENV === "development" && permiteRespaldo(error, { incluye404: true })) {
      const { coleccionDeRespaldo } = await import("./respaldo-dev");
      return coleccionDeRespaldo();
    }
    throw error;
  }
});

/** Devuelve `null` si el código no existe o la farmacia no es pública. */
export const obtenerFarmacia = cache(async (codigo: string): Promise<FarmaciaPublica | null> => {
  if (!esCodigoValido(codigo)) return null;
  try {
    return esquemaFarmacia.parse(
      await pedirApi(`/publico/farmacias/${encodeURIComponent(codigo)}`),
    );
  } catch (error) {
    if (error instanceof ErrorDeApi && error.estado === 404) return null;
    // RESPALDO-DEV: quitar cuando el backend esté listo
    if (process.env.NODE_ENV === "development" && permiteRespaldo(error, { incluye404: false })) {
      const { farmaciaDeRespaldo } = await import("./respaldo-dev");
      return farmaciaDeRespaldo(codigo);
    }
    throw error;
  }
});
