"use client";

import type { StyleSpecification } from "maplibre-gl";
import { useEffect, useState } from "react";
import { estiloLibre } from "./bases";
import { cargarEstiloGoogle } from "./estilos/estilo-google";
import type { IdBase } from "./tipos";

type Estilo = string | StyleSpecification;

/**
 * Estilo que debe mostrar MapLibre para un mapa base. Mientras «Estilo Google»
 * se descarga (o si falla) se mantiene el mapa que ya estaba en pantalla.
 */
export function useEstiloMapa(base: IdBase): { estilo: Estilo; fallo: boolean } {
  const [google, setGoogle] = useState<StyleSpecification | null>(null);
  const [intentoFallido, setIntentoFallido] = useState(false);
  const pideGoogle = base === "estilo-google";

  const disponible: Estilo | null = pideGoogle ? google : estiloLibre(base);
  const [anterior, setAnterior] = useState<Estilo>(() => disponible ?? estiloLibre("claro"));
  // Ajuste durante el renderizado: recuerda el último estilo que se pudo mostrar.
  if (disponible && disponible !== anterior) setAnterior(disponible);

  useEffect(() => {
    if (!pideGoogle || google) return;
    let vigente = true;
    cargarEstiloGoogle().then(
      (estilo) => {
        if (vigente) setGoogle(estilo);
      },
      (error: unknown) => {
        console.error(error);
        if (vigente) setIntentoFallido(true);
      },
    );
    return () => {
      vigente = false;
      // Al elegir otro mapa se olvida el fallo; volver a este lo reintenta.
      setIntentoFallido(false);
    };
  }, [pideGoogle, google]);

  return { estilo: disponible ?? anterior, fallo: pideGoogle && intentoFallido };
}
