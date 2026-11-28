"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { usePreferencia } from "./usePreferencia";

export const ANCHO_PANEL_MINIMO = 280;
export const ANCHO_PANEL_MAXIMO = 560;
const ANCHO_PANEL_INICIAL = 360;
/** Franja que siempre queda para el mapa: limita el panel en pantallas angostas. */
const MAPA_MINIMO = 320;

function suscribirVentana(avisar: () => void) {
  window.addEventListener("resize", avisar);
  return () => window.removeEventListener("resize", avisar);
}

/**
 * Estado del panel lateral (abierto y ancho), recordado en este navegador.
 * `abrirAlInicio` lo muestra aunque se hubiera dejado oculto (enlace a una
 * farmacia), sin cambiar la preferencia guardada.
 */
export function usePanelLateral(abrirAlInicio: boolean) {
  const [abiertoGuardado, guardarAbierto] = usePreferencia("farmacias.panel-abierto");
  const [anchoGuardado, guardarAncho] = usePreferencia("farmacias.panel-ancho");
  const anchoVentana = useSyncExternalStore(
    suscribirVentana,
    () => window.innerWidth,
    () => 1280,
  );
  const [forzado, setForzado] = useState(abrirAlInicio);
  // Solo se anima lo que hace la persona, nunca la preferencia restaurada al cargar.
  const [animar, setAnimar] = useState(false);

  const maximo = Math.max(
    ANCHO_PANEL_MINIMO,
    Math.min(ANCHO_PANEL_MAXIMO, anchoVentana - MAPA_MINIMO),
  );
  const limitar = useCallback(
    (ancho: number) => Math.round(Math.min(maximo, Math.max(ANCHO_PANEL_MINIMO, ancho))),
    [maximo],
  );

  const fijarAbierto = useCallback(
    (abierto: boolean) => {
      setAnimar(true);
      setForzado(false);
      guardarAbierto(abierto ? "si" : "no");
    },
    [guardarAbierto],
  );
  const fijarAncho = useCallback(
    (ancho: number) => {
      setAnimar(false);
      guardarAncho(String(limitar(ancho)));
    },
    [guardarAncho, limitar],
  );

  return {
    abierto: forzado || abiertoGuardado !== "no",
    ancho: limitar(Number(anchoGuardado) || ANCHO_PANEL_INICIAL),
    maximo,
    animar,
    limitar,
    fijarAbierto,
    fijarAncho,
  };
}

export type EstadoPanel = ReturnType<typeof usePanelLateral>;
