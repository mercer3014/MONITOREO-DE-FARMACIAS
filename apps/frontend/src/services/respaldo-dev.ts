// RESPALDO-DEV: quitar cuando el backend esté listo
/**
 * Lee la semilla del repositorio y la convierte al contrato público, para poder
 * trabajar en el sitio sin backend. Solo se importa con `next dev`.
 * No expone `enlaceOriginal` ni `observacion`: la API pública tampoco lo hace.
 */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ColeccionFarmacias, FarmaciaPublica } from "@farmacia/shared";
import { z } from "zod";
import type { Catalogos, Estadisticas } from "@/lib/tipos";

const NOMBRES_CARACTERISTICA: Record<string, string> = {
  aire_acondicionado: "Aire acondicionado",
  sol_en_vitrina: "Sol directo en vitrinas",
  registro_sanitario: "Registro sanitario visible",
};

const esquemaSemilla = z.array(
  z.object({
    codigo: z.string(),
    nombre: z.string().nullable(),
    direccion: z.string().nullable(),
    latitud: z.number(),
    longitud: z.number(),
    reportadoEn: z.string(),
    caracteristicas: z.record(z.string(), z.boolean().nullable()),
  }),
);

let avisado = false;

async function leerSemilla(): Promise<FarmaciaPublica[]> {
  if (!avisado) {
    console.warn("[RESPALDO-DEV] La API no responde: se usa database/seeds/farmacias-iies-jom.json");
    avisado = true;
  }
  const ruta = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "..",
    "..",
    "database",
    "seeds",
    "farmacias-iies-jom.json",
  );
  const semilla = esquemaSemilla.parse(JSON.parse(await readFile(ruta, "utf-8")));
  return semilla.map((f) => ({
    codigo: f.codigo,
    nombre: f.nombre,
    direccion: f.direccion,
    latitud: f.latitud,
    longitud: f.longitud,
    nivelRiesgo: null,
    caracteristicas: Object.entries(NOMBRES_CARACTERISTICA).map(([codigo, nombre]) => ({
      codigo,
      nombre,
      valor: f.caracteristicas[codigo] ?? null,
    })),
    campos: [],
    actualizadoEn: f.reportadoEn,
  }));
}

export async function coleccionDeRespaldo(): Promise<ColeccionFarmacias> {
  const farmacias = await leerSemilla();
  return {
    type: "FeatureCollection",
    features: farmacias.map(({ latitud, longitud, ...properties }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [longitud, latitud] },
      properties,
    })),
  };
}

export async function farmaciaDeRespaldo(codigo: string): Promise<FarmaciaPublica | null> {
  const farmacias = await leerSemilla();
  return farmacias.find((f) => f.codigo === codigo) ?? null;
}

export async function estadisticasDeRespaldo(): Promise<Estadisticas> {
  const farmacias = await leerSemilla();
  return {
    farmacias: farmacias.length,
    conNombre: farmacias.filter((f) => f.nombre).length,
    caracteristicas: Object.entries(NOMBRES_CARACTERISTICA).map(([codigo, nombre]) => {
      const valores = farmacias.map(
        (f) => f.caracteristicas.find((c) => c.codigo === codigo)?.valor ?? null,
      );
      return {
        codigo,
        nombre,
        si: valores.filter((v) => v === true).length,
        no: valores.filter((v) => v === false).length,
        sinDato: valores.filter((v) => v === null).length,
      };
    }),
  };
}

export async function catalogosDeRespaldo(): Promise<Catalogos> {
  return {
    caracteristicas: Object.entries(NOMBRES_CARACTERISTICA).map(([codigo, nombre]) => ({
      codigo,
      nombre,
    })),
    nivelesRiesgo: [],
  };
}
