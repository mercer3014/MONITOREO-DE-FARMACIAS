import type { ReactNode } from "react";
import { clases } from "@/lib/clases";

type Props = {
  titulo: string;
  children?: ReactNode;
  /** Botones o enlaces para salir del estado vacío. */
  accion?: ReactNode;
  icono?: ReactNode;
  nivelTitulo?: "h1" | "h2" | "h3";
  className?: string;
};

/** Sirve para «sin resultados», errores y páginas no encontradas. */
export function EstadoVacio({
  titulo,
  children,
  accion,
  icono,
  nivelTitulo: Titulo = "h2",
  className,
}: Props) {
  return (
    <div className={clases("flex flex-col items-start gap-3 py-6", className)}>
      {icono ? (
        <span aria-hidden="true" className="text-rojo-600">
          {icono}
        </span>
      ) : null}
      <Titulo className="text-titulo-3 font-bold">{titulo}</Titulo>
      {children ? <div className="max-w-[52ch] text-sm text-gris-600">{children}</div> : null}
      {accion ? <div className="flex flex-wrap gap-2 pt-1">{accion}</div> : null}
    </div>
  );
}
