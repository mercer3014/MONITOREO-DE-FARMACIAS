import type { ComponentProps } from "react";
import { clases } from "@/lib/clases";

type PropsTarjeta = ComponentProps<"div"> & {
  tono?: "claro" | "suave" | "marino";
};

const TONOS = {
  claro: "border-gris-200 bg-blanco",
  suave: "border-gris-200 bg-gris-050",
  marino: "sobre-marino border-marino-900 bg-marino-900 text-blanco",
} as const;

/** Superficie con borde fino. Sin sombra: las sombras son solo para lo que flota. */
export function Tarjeta({ tono = "claro", className, ...resto }: PropsTarjeta) {
  return (
    <div
      className={clases("rounded-superficie border p-4 sm:p-5", TONOS[tono], className)}
      {...resto}
    />
  );
}
