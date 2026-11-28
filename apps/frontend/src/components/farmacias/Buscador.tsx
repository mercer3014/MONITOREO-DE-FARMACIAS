"use client";

import { MagnifyingGlass, X } from "@phosphor-icons/react";
import type { KeyboardEvent, Ref } from "react";
import { Campo } from "@/components/ui/Campo";

type Props = {
  valor: string;
  alCambiar: (valor: string) => void;
  /** Tecla Intro: elige el primer resultado. */
  alConfirmar: () => void;
  /** Flecha abajo: pasa el foco a la lista. */
  alBajar?: () => void;
  alEnfocar?: () => void;
  ref?: Ref<HTMLInputElement>;
  className?: string;
};

export function Buscador({
  valor,
  alCambiar,
  alConfirmar,
  alBajar,
  alEnfocar,
  ref,
  className,
}: Props) {
  function alPulsarTecla(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "Enter") {
      evento.preventDefault();
      alConfirmar();
    } else if (evento.key === "ArrowDown" && alBajar) {
      evento.preventDefault();
      alBajar();
    } else if (evento.key === "Escape" && valor) {
      evento.preventDefault();
      alCambiar("");
    }
  }

  return (
    <Campo
      ref={ref}
      className={className}
      etiqueta="Buscar farmacia por nombre o código"
      ocultarEtiqueta
      type="search"
      enterKeyHint="search"
      autoComplete="off"
      placeholder="Nombre o código"
      value={valor}
      onChange={(evento) => alCambiar(evento.target.value)}
      onKeyDown={alPulsarTecla}
      onFocus={alEnfocar}
      icono={<MagnifyingGlass size={20} />}
      accion={
        valor ? (
          <button
            type="button"
            onClick={() => alCambiar("")}
            aria-label="Borrar la búsqueda"
            className="flex size-11 shrink-0 items-center justify-center rounded-control text-gris-600 hover:text-marino-900 -outline-offset-3"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : null
      }
    />
  );
}
