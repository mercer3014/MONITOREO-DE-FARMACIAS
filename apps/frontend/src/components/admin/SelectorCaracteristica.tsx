import type { ReactNode } from "react";
import { clases } from "@/lib/clases";

type Valor = boolean | null;

type Props = {
  nombre: string;
  valor: Valor;
  alCambiar: (valor: Valor) => void;
  /** Insignia u otra marca junto al nombre. */
  marca?: ReactNode;
};

const OPCIONES: { valor: Valor; etiqueta: string; activa: string; inactiva: string }[] = [
  {
    valor: true,
    etiqueta: "Sí",
    activa: "border-marino-900 bg-marino-900 text-blanco",
    inactiva: "border-gris-400 bg-blanco text-marino-900 hover:border-marino-900",
  },
  {
    valor: false,
    etiqueta: "No",
    activa: "border-marino-900 bg-blanco text-marino-900 ring-2 ring-marino-900",
    inactiva: "border-gris-400 bg-blanco text-marino-900 hover:border-marino-900",
  },
  {
    valor: null,
    etiqueta: "Sin dato",
    activa: "trama-sin-dato border-dashed border-gris-400 text-gris-700 ring-2 ring-gris-400",
    inactiva: "trama-sin-dato border-dashed border-gris-300 text-gris-600 hover:border-gris-400",
  },
];

export function SelectorCaracteristica({ nombre, valor, alCambiar, marca }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold">
        {nombre}
        {marca}
      </legend>
      <div className="grid grid-cols-3 gap-1">
        {OPCIONES.map((opcion) => {
          const seleccionado = valor === opcion.valor;
          return (
            <button
              key={opcion.etiqueta}
              type="button"
              aria-pressed={seleccionado}
              onClick={() => alCambiar(opcion.valor)}
              className={clases(
                "min-h-11 rounded-control border px-1 text-xs font-semibold transition-colors",
                seleccionado ? opcion.activa : opcion.inactiva,
              )}
            >
              {opcion.etiqueta}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}