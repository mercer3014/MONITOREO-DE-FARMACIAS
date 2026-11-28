"use client";

import { useCallback, useState } from "react";
import type { Posicion } from "@/components/mapa/tipos";

/**
 * Ubicación del visitante, solo cuando la pide. Se queda en el navegador:
 * no se envía a ningún servidor del proyecto.
 */
export function useMiUbicacion(alEncontrar: (posicion: Posicion) => void) {
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const solicitar = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setError("Este navegador no permite obtener la ubicación.");
      return;
    }
    setBuscando(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nueva = { latitud: coords.latitude, longitud: coords.longitude };
        setPosicion(nueva);
        setBuscando(false);
        alEncontrar(nueva);
      },
      (fallo) => {
        setBuscando(false);
        setError(
          fallo.code === fallo.PERMISSION_DENIED
            ? "No diste permiso para usar tu ubicación. Actívalo en los ajustes del navegador."
            : "No se pudo obtener tu ubicación. Inténtalo de nuevo en un lugar con señal.",
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }, [alEncontrar]);

  const descartarError = useCallback(() => setError(null), []);

  return { posicion, buscando, error, solicitar, descartarError };
}
