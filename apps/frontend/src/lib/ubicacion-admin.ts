import {
  extraerCoordenadas,
  type FuenteUbicacion,
  type OrigenCoordenada,
  type ResultadoCoordenadas,
} from "@farmacia/shared";

const ETIQUETAS_ORIGEN: Record<OrigenCoordenada, string> = {
  texto_decimal: "Coordenada decimal",
  texto_dms: "Grados, minutos y segundos",
  uri_geo: "Enlace geo:",
  url_pin: "Pin de Google Maps",
  url_consulta: "Consulta en Google Maps",
  url_centro: "Centro de vista en Google Maps",
};

export function etiquetaOrigen(origen: OrigenCoordenada): string {
  return ETIQUETAS_ORIGEN[origen];
}

export function interpretarEntrada(texto: string): ResultadoCoordenadas {
  return extraerCoordenadas(texto);
}

export function origenAFuente(origen: OrigenCoordenada, desdeEnlaceCorto = false): FuenteUbicacion {
  if (desdeEnlaceCorto) return "enlace_corto";
  if (origen === "url_pin" || origen === "url_consulta" || origen === "url_centro") {
    return "enlace_google";
  }
  return "coordenada_manual";
}