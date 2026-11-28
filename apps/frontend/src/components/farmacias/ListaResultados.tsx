"use client";

import type { FeatureFarmacia } from "@farmacia/shared";
import type { KeyboardEvent, Ref } from "react";
import { Boton } from "@/components/ui/Boton";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { clases } from "@/lib/clases";
import { textoValor } from "@/lib/formato";

type Props = {
  farmacias: FeatureFarmacia[];
  seleccionada: string | null;
  alElegir: (codigo: string) => void;
  alLimpiar: () => void;
  ref?: Ref<HTMLUListElement>;
};

function resumen(farmacia: FeatureFarmacia): string {
  const conDato = farmacia.properties.caracteristicas.filter((c) => c.valor !== null);
  if (!conDato.length) return "Sin datos de campo";
  return conDato.map((c) => `${c.nombre}: ${textoValor(c.valor).toLowerCase()}`).join(", ");
}

/** Flechas, Inicio y Fin mueven el foco entre resultados. */
function moverFoco(evento: KeyboardEvent<HTMLUListElement>) {
  const botones = [...evento.currentTarget.querySelectorAll("button")];
  const actual = botones.indexOf(document.activeElement as HTMLButtonElement);
  if (actual < 0) return;
  const destino: Record<string, number> = {
    ArrowDown: Math.min(actual + 1, botones.length - 1),
    ArrowUp: Math.max(actual - 1, 0),
    Home: 0,
    End: botones.length - 1,
  };
  if (!(evento.key in destino)) return;
  evento.preventDefault();
  botones[destino[evento.key]].focus();
}

export function ListaResultados({ farmacias, seleccionada, alElegir, alLimpiar, ref }: Props) {
  if (!farmacias.length) {
    return (
      <EstadoVacio
        titulo="Ninguna farmacia coincide"
        className="px-4"
        accion={
          <Boton variante="secundario" onClick={alLimpiar}>
            Quitar búsqueda y filtros
          </Boton>
        }
      >
        Prueba con otro nombre o cambia los filtros. La mayoría de los puntos todavía no tiene
        nombre: puedes ubicarlos en el mapa.
      </EstadoVacio>
    );
  }

  return (
    <ul ref={ref} onKeyDown={moverFoco} aria-label="Resultados">
      {farmacias.map((farmacia) => {
        const { codigo, nombre } = farmacia.properties;
        const actual = codigo === seleccionada;
        return (
          <li
            key={codigo}
            className="border-b border-gris-200 [content-visibility:auto] [contain-intrinsic-size:auto_4rem]"
          >
            <button
              type="button"
              data-codigo={codigo}
              onClick={() => alElegir(codigo)}
              aria-current={actual ? "true" : undefined}
              className={clases(
                "flex min-h-15 w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left -outline-offset-3",
                actual ? "bg-gris-100" : "hover:bg-gris-050",
              )}
            >
              <span className="flex w-full items-baseline justify-between gap-3">
                <span
                  className={clases(
                    "min-w-0 text-sm",
                    nombre ? "font-semibold" : "text-gris-600",
                  )}
                >
                  {nombre ?? "Sin nombre registrado"}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums">{codigo}</span>
              </span>
              <span className="text-xs text-gris-600">{resumen(farmacia)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
