import Link from "next/link";
import type { ComponentProps } from "react";
import { clases } from "@/lib/clases";

export type VarianteBoton = "primario" | "secundario" | "fantasma" | "claro";
export type TamanoBoton = "normal" | "grande" | "icono";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-control border font-semibold " +
  "transition-colors duration-[var(--duracion-rapida)] select-none " +
  "disabled:opacity-55 aria-disabled:opacity-55";

const VARIANTES: Record<VarianteBoton, string> = {
  primario:
    "border-rojo-600 bg-rojo-600 text-blanco hover:bg-rojo-700 hover:border-rojo-700 active:bg-rojo-800",
  secundario:
    "border-gris-400 bg-blanco text-marino-900 hover:border-marino-900 hover:bg-gris-050 active:bg-gris-100",
  fantasma:
    "border-transparent bg-transparent text-marino-900 hover:bg-gris-100 active:bg-gris-200",
  /* Para superficies marinas. */
  claro:
    "border-marino-600 bg-transparent text-blanco hover:border-blanco hover:bg-marino-800 active:bg-marino-700",
};

/* Todos los tamaños respetan el objetivo táctil mínimo de 44 px. */
const TAMANOS: Record<TamanoBoton, string> = {
  normal: "min-h-11 px-4 text-sm",
  grande: "min-h-13 px-6 text-base",
  icono: "size-11 shrink-0 p-0",
};

export function clasesBoton(
  variante: VarianteBoton = "primario",
  tamano: TamanoBoton = "normal",
  extra?: string,
) {
  return clases(BASE, VARIANTES[variante], TAMANOS[tamano], extra);
}

type PropsBoton = ComponentProps<"button"> & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
};

export function Boton({ variante, tamano, className, type = "button", ...resto }: PropsBoton) {
  return <button type={type} className={clasesBoton(variante, tamano, className)} {...resto} />;
}

type PropsEnlaceBoton = ComponentProps<typeof Link> & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
};

/** Navegación interna con apariencia de botón. */
export function EnlaceBoton({ variante, tamano, className, ...resto }: PropsEnlaceBoton) {
  return <Link className={clasesBoton(variante, tamano, className)} {...resto} />;
}

type PropsEnlaceExterno = ComponentProps<"a"> & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
};

/** Enlace a otro sitio, en una pestaña nueva, con apariencia de botón. */
export function EnlaceExterno({
  variante,
  tamano,
  className,
  children,
  ...resto
}: PropsEnlaceExterno) {
  return (
    <a
      className={clasesBoton(variante, tamano, className)}
      target="_blank"
      rel="noopener noreferrer"
      {...resto}
    >
      {children}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}
