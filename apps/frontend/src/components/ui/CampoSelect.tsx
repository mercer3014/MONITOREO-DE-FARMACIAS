import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { clases } from "@/lib/clases";

export type OpcionSelect = { valor: string; etiqueta: string };

type Props = Omit<ComponentProps<"select">, "children"> & {
  etiqueta: string;
  opciones: readonly OpcionSelect[];
  ocultarEtiqueta?: boolean;
  ayuda?: ReactNode;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
};

export function CampoSelect({
  etiqueta,
  opciones,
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
      <div
        className={clases(
          "flex min-h-11 items-center rounded-control border bg-blanco px-3",
          "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-rojo-600",
          error ? "border-rojo-600" : "border-gris-400",
        )}
      >
        <select
          ref={ref}
          id={idCampo}
          aria-invalid={error ? true : undefined}
          aria-describedby={clases(idAyuda, idError) || undefined}
          className="min-h-11 w-full min-w-0 bg-transparent text-base text-marino-900 outline-none"
          {...resto}
        >
          {opciones.map((opcion) => (
            <option key={opcion.valor || "vacio"} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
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
