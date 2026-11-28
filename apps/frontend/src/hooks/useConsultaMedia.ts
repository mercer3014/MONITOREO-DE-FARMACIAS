"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Resultado de una consulta CSS. En el servidor siempre es `false`. */
export function useConsultaMedia(consulta: string): boolean {
  const suscribir = useCallback(
    (avisar: () => void) => {
      const media = window.matchMedia(consulta);
      media.addEventListener("change", avisar);
      return () => media.removeEventListener("change", avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(
    suscribir,
    () => window.matchMedia(consulta).matches,
    () => false,
  );
}
