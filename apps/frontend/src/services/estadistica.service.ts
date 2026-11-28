/**
 * Cifras públicas (solo servidor).
 *
 * `@farmacia/shared` todavía no define la forma de `GET /publico/estadisticas`.
 * Forma esperada:
 *   { farmacias, conNombre, caracteristicas: [{ codigo, nombre, si, no, sinDato }] }
 * Se toleran además las variantes que describe el encargo del backend
 * («totales» y conteos por característica en forma de objeto).
 * Si llega otra cosa, falla: la página muestra un error y no cifras inventadas.
 */
import "server-only";
import { cache } from "react";
import { z } from "zod";
import { pedirApi, permiteRespaldo } from "@/lib/api-cliente";
import type { Estadisticas } from "@/lib/tipos";

const cantidad = z.number().int().min(0);
const conteos = { si: cantidad, no: cantidad, sinDato: cantidad };

const listaCaracteristicas = z.array(
  z.object({ codigo: z.string(), nombre: z.string().optional(), ...conteos }),
);
const mapaCaracteristicas = z.record(
  z.string(),
  z.object({ nombre: z.string().optional(), ...conteos }),
);

const esquemaRespuesta = z.object({
  farmacias: cantidad.optional(),
  total: cantidad.optional(),
  conNombre: cantidad.optional(),
  totales: z
    .object({ farmacias: cantidad.optional(), conNombre: cantidad.optional() })
    .optional(),
  caracteristicas: z.union([listaCaracteristicas, mapaCaracteristicas]).optional(),
  porCaracteristica: z.union([listaCaracteristicas, mapaCaracteristicas]).optional(),
});

const NOMBRES_CONOCIDOS: Record<string, string> = {
  aire_acondicionado: "Aire acondicionado",
  sol_en_vitrina: "Sol directo en vitrinas",
  registro_sanitario: "Registro sanitario visible",
};

function convertir(dato: unknown): Estadisticas {
  const r = esquemaRespuesta.parse(dato);
  const farmacias = r.farmacias ?? r.totales?.farmacias ?? r.total;
  const conNombre = r.conNombre ?? r.totales?.conNombre;
  const origen = r.caracteristicas ?? r.porCaracteristica;
  if (farmacias === undefined || conNombre === undefined || origen === undefined) {
    throw new Error("La respuesta de /publico/estadisticas no tiene la forma esperada");
  }
  const lista = Array.isArray(origen)
    ? origen
    : Object.entries(origen).map(([codigo, valor]) => ({ codigo, ...valor }));

  return {
    farmacias,
    conNombre,
    caracteristicas: lista.map((c) => ({
      ...c,
      nombre: c.nombre ?? NOMBRES_CONOCIDOS[c.codigo] ?? c.codigo.replaceAll("_", " "),
    })),
  };
}

export const obtenerEstadisticas = cache(async (): Promise<Estadisticas> => {
  try {
    return convertir(await pedirApi("/publico/estadisticas"));
  } catch (error) {
    // RESPALDO-DEV: quitar cuando el backend esté listo
    if (process.env.NODE_ENV === "development" && permiteRespaldo(error, { incluye404: true })) {
      const { estadisticasDeRespaldo } = await import("./respaldo-dev");
      return estadisticasDeRespaldo();
    }
    throw error;
  }
});
