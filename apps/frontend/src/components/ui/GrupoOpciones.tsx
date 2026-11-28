"use client";

import { useId, type ReactNode } from "react";
import { clases } from "@/lib/clases";

export type Opcion<V extends string> = {
  valor: V;
  etiqueta: ReactNode;
  /** Cuántos elementos quedarían con esta opción. */
  conteo?: number;
};

type Props<V extends string> = {
  leyenda: string;
  opciones: ReadonlyArray<Opcion<V>>;
  valor: V;
  alCambiar: (valor: V) => void;
  /** Número de columnas de la rejilla. */
  columnas?: 2 | 3 | 4;
};

const COLUMNAS = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" } as const;

/**
 * Selector de una sola opción. Usa radios nativos, de modo que el teclado
 * (flechas, tabulador) funciona sin código adicional.
 */
export function GrupoOpciones<V extends string>({
  leyenda,
  opciones,
  valor,
  alCambiar,
  columnas = 4,
}: Props<V>) {
  const nombre = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{leyenda}</legend>
      <div className={clases("grid gap-1", COLUMNAS[columnas])}>
        {opciones.map((opcion) => (
          <label key={opcion.valor} className="relative min-w-0 cursor-pointer">
            <input
              type="radio"
              name={nombre}
              value={opcion.valor}
              checked={valor === opcion.valor}
              onChange={() => alCambiar(opcion.valor)}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span
              className={clases(
                "pointer-events-none flex min-h-11 flex-col items-center justify-center rounded-control border px-1 py-1 text-center leading-tight",
                "border-gris-400 bg-blanco text-marino-900 peer-hover:border-marino-900",
                "peer-checked:border-marino-900 peer-checked:bg-marino-900 peer-checked:text-blanco",
                "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rojo-600",
              )}
            >
              <span className="text-xs font-semibold">{opcion.etiqueta}</span>
              {opcion.conteo !== undefined ? (
                <span className="text-xs tabular-nums opacity-80">{opcion.conteo}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
