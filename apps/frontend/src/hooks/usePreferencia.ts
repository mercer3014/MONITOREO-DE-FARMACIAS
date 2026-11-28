"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENTO = "preferencia-cambiada";

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** Respaldo en memoria por si el navegador bloquea el almacenamiento local. */
const memoria = new Map<string, string>();

function leer(clave: string): string | null {
  const reciente = memoria.get(clave);
  if (reciente !== undefined) return reciente;
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

/** Preferencia guardada en este navegador (no viaja al servidor). */
export function usePreferencia(clave: string): [string | null, (valor: string) => void] {
  const valor = useSyncExternalStore(
    suscribir,
    () => leer(clave),
    () => null,
  );
  const guardar = useCallback(
    (nuevo: string) => {
      memoria.set(clave, nuevo);
      try {
        window.localStorage.setItem(clave, nuevo);
      } catch {
        // Sin almacenamiento: la preferencia dura lo que dure la pestaña.
      }
      window.dispatchEvent(new Event(EVENTO));
    },
    [clave],
  );
  return [valor, guardar];
}
