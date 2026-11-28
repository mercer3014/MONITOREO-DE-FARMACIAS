import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { clases } from "@/lib/clases";

type PropsCampo = ComponentProps<"input"> & {
  etiqueta: string;
  /** Oculta la etiqueta a la vista, pero la conserva para lectores de pantalla. */
  ocultarEtiqueta?: boolean;
  ayuda?: ReactNode;
  error?: string;
  /** Icono decorativo a la izquierda. */
  icono?: ReactNode;
  /** Control a la derecha, por ejemplo un botón para borrar. */
  accion?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export function Campo({
  etiqueta,
  ocultarEtiqueta,
  ayuda,
  error,
  icono,
  accion,
  id,
  className,
  ref,
  ...resto
}: PropsCampo) {
  const generado = useId();
  const idCampo = id ?? generado;
  const idAyuda = ayuda ? `${idCampo}-ayuda` : undefined;
  const idError = error ? `${idCampo}-error` : undefined;

  return (
    <div className={clases("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={idCampo}
        className={clases("text-sm font-semibold", ocultarEtiqueta && "sr-only")}
      >
        {etiqueta}
      </label>
      <div
        className={clases(
          "flex min-h-11 items-center gap-2 rounded-control border bg-blanco pl-3",
          "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-rojo-600",
          error ? "border-rojo-600" : "border-gris-400",
          !accion && "pr-3",
        )}
      >
        {icono ? (
          <span aria-hidden="true" className="flex shrink-0 text-gris-500">
            {icono}
          </span>
        ) : null}
        {/* 16 px como mínimo: evita el zoom automático de iOS al enfocar. */}
        <input
          ref={ref}
          id={idCampo}
          aria-invalid={error ? true : undefined}
          aria-describedby={clases(idAyuda, idError) || undefined}
          className="min-h-11 w-full min-w-0 bg-transparent text-base text-marino-900 outline-none placeholder:text-gris-500 [&::-webkit-search-cancel-button]:hidden"
          {...resto}
        />
        {accion}
      </div>
      {ayuda ? (
        <p id={idAyuda} className="text-xs text-gris-600">
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={idError} className="text-xs font-semibold text-rojo-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
