"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { clases } from "@/lib/clases";
import { CURVA_SALIDA, DURACION } from "@/lib/movimiento";

export type Pestana<V extends string> = {
  valor: V;
  etiqueta: ReactNode;
  contenido: ReactNode;
};

type Props<V extends string> = {
  /** Nombre del conjunto de pestañas para lectores de pantalla. */
  nombre: string;
  pestanas: ReadonlyArray<Pestana<V>>;
  activa: V;
  alCambiar: (valor: V) => void;
  className?: string;
};

/** Pestañas con navegación por flechas, Inicio y Fin (patrón WAI-ARIA). */
export function Pestanas<V extends string>({
  nombre,
  pestanas,
  activa,
  alCambiar,
  className,
}: Props<V>) {
  const base = useId();
  const botones = useRef(new Map<V, HTMLButtonElement>());
  const sinMovimiento = useReducedMotion();

  function alPulsarTecla(evento: KeyboardEvent<HTMLDivElement>) {
    const actual = pestanas.findIndex((p) => p.valor === activa);
    const ultimo = pestanas.length - 1;
    let siguiente: number | null = null;
    if (evento.key === "ArrowRight") siguiente = actual === ultimo ? 0 : actual + 1;
    if (evento.key === "ArrowLeft") siguiente = actual === 0 ? ultimo : actual - 1;
    if (evento.key === "Home") siguiente = 0;
    if (evento.key === "End") siguiente = ultimo;
    if (siguiente === null) return;
    evento.preventDefault();
    const valor = pestanas[siguiente].valor;
    alCambiar(valor);
    botones.current.get(valor)?.focus();
  }

  return (
    <div className={clases("flex min-h-0 flex-col", className)}>
      <div
        role="tablist"
        aria-label={nombre}
        onKeyDown={alPulsarTecla}
        className="flex shrink-0 border-b border-gris-200"
      >
        {pestanas.map((pestana) => {
          const seleccionada = pestana.valor === activa;
          return (
            <button
              key={pestana.valor}
              ref={(nodo) => {
                if (nodo) botones.current.set(pestana.valor, nodo);
                else botones.current.delete(pestana.valor);
              }}
              type="button"
              role="tab"
              id={`${base}-pestana-${pestana.valor}`}
              aria-controls={`${base}-panel-${pestana.valor}`}
              aria-selected={seleccionada}
              tabIndex={seleccionada ? 0 : -1}
              onClick={() => alCambiar(pestana.valor)}
              className={clases(
                "relative min-h-11 min-w-0 flex-1 px-2 text-sm font-semibold -outline-offset-3",
                seleccionada ? "text-marino-900" : "text-gris-600 hover:text-marino-900",
              )}
            >
              {pestana.etiqueta}
              {seleccionada ? (
                <motion.span
                  layoutId={sinMovimiento ? undefined : `${base}-marca`}
                  transition={{ duration: DURACION.media, ease: CURVA_SALIDA }}
                  className="absolute inset-x-0 -bottom-px h-[3px] bg-rojo-600"
                />
              ) : null}
            </button>
          );
        })}
      </div>
      {pestanas.map((pestana) => (
        <div
          key={pestana.valor}
          role="tabpanel"
          id={`${base}-panel-${pestana.valor}`}
          aria-labelledby={`${base}-pestana-${pestana.valor}`}
          hidden={pestana.valor !== activa}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {pestana.contenido}
        </div>
      ))}
    </div>
  );
}
