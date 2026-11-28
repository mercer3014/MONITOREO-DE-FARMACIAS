/**
 * Catálogos públicos (solo servidor): características activas y niveles de riesgo.
 * Son opcionales para el mapa: si fallan, las características se deducen de los
 * propios puntos y la leyenda usa los tres niveles previstos.
 */
import "server-only";
import { cache } from "react";
import { z } from "zod";
import { pedirApi, permiteRespaldo } from "@/lib/api-cliente";
import { colorSeguro } from "@/lib/formato";
import type { Catalogos } from "@/lib/tipos";

const nivel = z.object({
  codigo: z.string(),
  nombre: z.string(),
  color: z.string().optional(),
  colorHex: z.string().optional(),
});

const esquemaRespuesta = z.object({
  caracteristicas: z.array(z.object({ codigo: z.string(), nombre: z.string() })),
  nivelesRiesgo: z.array(nivel).optional(),
  niveles: z.array(nivel).optional(),
});

function convertir(dato: unknown): Catalogos {
  const r = esquemaRespuesta.parse(dato);
  return {
    caracteristicas: r.caracteristicas,
    nivelesRiesgo: (r.nivelesRiesgo ?? r.niveles ?? []).flatMap((n) => {
      const color = colorSeguro(n.color ?? n.colorHex);
      return color ? [{ codigo: n.codigo, nombre: n.nombre, color }] : [];
    }),
  };
}

export const obtenerCatalogos = cache(async (): Promise<Catalogos> => {
  try {
    return convertir(await pedirApi("/publico/catalogos"));
  } catch (error) {
    // RESPALDO-DEV: quitar cuando el backend esté listo
    if (process.env.NODE_ENV === "development" && permiteRespaldo(error, { incluye404: true })) {
      const { catalogosDeRespaldo } = await import("./respaldo-dev");
      return catalogosDeRespaldo();
    }
    throw error;
  }
});
