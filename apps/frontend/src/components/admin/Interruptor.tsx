"use client";

import { clases } from "@/lib/clases";

type Props = {
  etiqueta: string;
  marcado: boolean;
  alCambiar: (valor: boolean) => void;
  ayuda?: string;
  disabled?: boolean;
};

/** Casilla con forma de interruptor. El objetivo táctil es toda la fila. */
export function Interruptor({ etiqueta, marcado, alCambiar, ayuda, disabled }: Props) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{etiqueta}</span>
        {ayuda ? <span className="block text-xs text-gris-600">{ayuda}</span> : null}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={marcado}
          disabled={disabled}
          onChange={(evento) => alCambiar(evento.target.checked)}
        />
        <span
          aria-hidden="true"
          className={clases(
            "block h-7 w-12 rounded-pleno border border-gris-400 bg-gris-100",
            "peer-checked:border-marino-900 peer-checked:bg-marino-900",
            "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rojo-600",
            "peer-disabled:opacity-55",
            "peer-checked:[&>span]:translate-x-5",
          )}
        >
          <span className="absolute top-0.5 left-0.5 size-5 rounded-pleno border border-gris-300 bg-blanco transition-transform duration-[var(--duracion-rapida)]" />
        </span>
      </span>
    </label>
  );
}
