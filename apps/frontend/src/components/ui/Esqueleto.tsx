import type { ReactNode } from "react";
import { clases } from "@/lib/clases";

type Props = {
  className?: string;
  /** Para superficies marinas. */
  oscuro?: boolean;
};

/** Marcador de posición mientras llega el contenido. */
export function Esqueleto({ className, oscuro }: Props) {
  return (
    <span
      aria-hidden="true"
      className={clases(
        "block animate-pulse rounded-control",
        oscuro ? "bg-marino-700" : "bg-gris-200",
        className,
      )}
    />
  );
}

/** Envoltura que anuncia la carga a los lectores de pantalla. */
export function Cargando({
  texto,
  className,
  children,
}: {
  texto: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{texto}</span>
      {children}
    </div>
  );
}
