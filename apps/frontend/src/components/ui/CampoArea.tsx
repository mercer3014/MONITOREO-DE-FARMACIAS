import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { clases } from "@/lib/clases";

type Props = ComponentProps<"textarea"> & {
  etiqueta: string;
  ocultarEtiqueta?: boolean;
  ayuda?: ReactNode;
  error?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function CampoArea({
  etiqueta,
  ocultarEtiqueta,
  ayuda,
  error,
  id,
  className,
  ref,
  ...resto
}: Props) {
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
      <textarea
        ref={ref}
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={clases(idAyuda, idError) || undefined}
        className={clases(
          "min-h-24 w-full resize-y rounded-control border bg-blanco px-3 py-2.5 text-base text-marino-900 outline-none",
          "placeholder:text-gris-500 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-rojo-600",
          error ? "border-rojo-600" : "border-gris-400",
        )}
        {...resto}
      />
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