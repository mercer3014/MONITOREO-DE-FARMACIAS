import type { StyleSpecification } from "maplibre-gl";
import { URL_ESTILO_ORIGEN } from "./estilos/estilo-google";
import type { IdBase } from "./tipos";

export const CLAVE_GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export type MapaBase = { id: IdBase; nombre: string };

/** El orden es el del selector. */
const BASES_LIBRES: MapaBase[] = [
  { id: "claro", nombre: "Claro" },
  { id: "estilo-google", nombre: "Estilo Google" },
  { id: "satelite", nombre: "Satélite" },
  { id: "calles", nombre: "Calles" },
];

/** Google solo aparece como opción si hay una clave configurada. */
export const MAPAS_BASE: MapaBase[] = CLAVE_GOOGLE
  ? [...BASES_LIBRES, { id: "google", nombre: "Google Maps" }]
  : BASES_LIBRES;

export const BASE_INICIAL: IdBase = "claro";

export function esBaseValida(valor: string | null): valor is IdBase {
  return MAPAS_BASE.some((base) => base.id === valor);
}

const SATELITE: StyleSpecification = {
  version: 8,
  // Tipografías de OpenFreeMap para poder escribir el número de cada grupo.
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: "Esri, Maxar, Earthstar Geographics",
    },
  },
  layers: [{ id: "esri", type: "raster", source: "esri" }],
};

const CLARO = "https://tiles.openfreemap.org/styles/positron";

/**
 * Estilo que MapLibre puede cargar directamente. «estilo-google» se construye en
 * el navegador (ver `useEstiloMapa`): aquí solo se devuelve su estilo de origen.
 */
export function estiloLibre(base: IdBase): string | StyleSpecification {
  if (base === "satelite") return SATELITE;
  if (base === "calles" || base === "estilo-google") return URL_ESTILO_ORIGEN;
  return CLARO;
}
