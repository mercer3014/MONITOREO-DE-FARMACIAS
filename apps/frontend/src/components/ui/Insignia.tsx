import type { ComponentProps } from "react";
import { clases } from "@/lib/clases";

export type TonoInsignia = "si" | "no" | "sinDato" | "neutro" | "aviso";

const TONOS: Record<TonoInsignia, string> = {
  si: "border-marino-900 bg-marino-900 text-blanco",
  no: "border-marino-900 bg-blanco text-marino-900",
  sinDato: "border-dashed border-gris-400 bg-gris-050 text-gris-600",
  neutro: "border-gris-300 bg-gris-100 text-marino-900",
  aviso: "border-rojo-600 bg-rojo-050 text-rojo-800",
};

type PropsInsignia = ComponentProps<"span"> & { tono?: TonoInsignia };

export function Insignia({ tono = "neutro", className, ...resto }: PropsInsignia) {
  return (
    <span
      className={clases(
        "inline-flex items-center gap-1.5 rounded-control border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONOS[tono],
        className,
      )}
      {...resto}
    />
  );
}
