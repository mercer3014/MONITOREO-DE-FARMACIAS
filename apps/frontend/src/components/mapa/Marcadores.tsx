"use client";

import { motion, useReducedMotion } from "motion/react";
import { CURVA_SALIDA, DURACION } from "@/lib/movimiento";

/** Mira de topógrafo sobre la farmacia elegida. No usa rojo para no sugerir riesgo. */
export function MarcaSeleccion({ color }: { color: string }) {
  const sinMovimiento = useReducedMotion();
  return (
    <motion.svg
      width="56"
      height="56"
      viewBox="0 0 56 56"
      aria-hidden="true"
      className="pointer-events-none block"
      initial={{ scale: sinMovimiento ? 1 : 1.7, opacity: sinMovimiento ? 1 : 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: sinMovimiento ? 0 : DURACION.lenta, ease: CURVA_SALIDA }}
    >
      <circle cx="28" cy="28" r="18" fill="none" stroke="#ffffff" strokeWidth="7" />
      <circle cx="28" cy="28" r="18" fill="none" stroke="#07152a" strokeWidth="3" />
      <path d="M28 2v11M28 43v11M2 28h11M43 28h11" stroke="#ffffff" strokeWidth="6" />
      <path d="M28 2v11M28 43v11M2 28h11M43 28h11" stroke="#07152a" strokeWidth="2.5" />
      <circle cx="28" cy="28" r="8" fill={color} stroke="#ffffff" strokeWidth="2.5" />
    </motion.svg>
  );
}

export function MarcaUbicacion() {
  return (
    <span
      role="img"
      aria-label="Tu ubicación"
      title="Tu ubicación"
      className="flex size-9 items-center justify-center rounded-pleno bg-marino-900/18"
    >
      <span className="flex size-5 items-center justify-center rounded-pleno border-[3px] border-marino-900 bg-blanco shadow-flotante">
        <span className="size-1.5 rounded-pleno bg-rojo-600" />
      </span>
    </span>
  );
}
