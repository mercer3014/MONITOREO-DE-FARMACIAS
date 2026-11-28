"use client";

import { Check, CircleNotch, Crosshair, Minus, Plus, Stack } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { clases } from "@/lib/clases";
import { DURACION } from "@/lib/movimiento";
import { MAPAS_BASE } from "./bases";
import { MiniaturaBase } from "./MiniaturaBase";
import type { IdBase } from "./tipos";

type Props = {
  base: IdBase;
  alCambiarBase: (base: IdBase) => void;
  alAcercar: () => void;
  alAlejar: () => void;
  alUbicar: () => void;
  buscandoUbicacion: boolean;
  className?: string;
};

const BOTON =
  "flex size-11 items-center justify-center bg-blanco text-marino-900 hover:bg-gris-100 active:bg-gris-200 -outline-offset-3";

function SelectorBase({ base, alCambiarBase }: Pick<Props, "base" | "alCambiarBase">) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const sinMovimiento = useReducedMotion();

  useEffect(() => {
    if (!abierto) return;
    function fuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false);
    }
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  const actual = MAPAS_BASE.find((opcion) => opcion.id === base)?.nombre;

  return (
    <div
      ref={contenedor}
      className="relative self-end"
      onKeyDown={(evento) => {
        if (evento.key === "Escape" && abierto) {
          evento.stopPropagation();
          setAbierto(false);
          boton.current?.focus();
        }
      }}
    >
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={`Mapa: ${actual}. Cambiar de mapa`}
        title="Cambiar de mapa"
        className="flex h-11 items-center gap-2 rounded-control bg-blanco px-3 text-sm font-semibold text-marino-900 shadow-flotante -outline-offset-3 hover:bg-gris-100 active:bg-gris-200"
      >
        <Stack size={20} aria-hidden="true" />
        Mapa
      </button>
      <AnimatePresence>
        {abierto ? (
          <motion.fieldset
            id={id}
            initial={{ opacity: 0, x: sinMovimiento ? 0 : 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: sinMovimiento ? 0 : DURACION.rapida }}
            className="absolute top-0 right-full mr-2 w-60 rounded-superficie border border-gris-200 bg-blanco p-2 shadow-flotante"
          >
            <legend className="sr-only">Mapa base</legend>
            <div className="grid grid-cols-2 gap-2">
              {MAPAS_BASE.map((opcion) => {
                const elegido = base === opcion.id;
                return (
                  <label
                    key={opcion.id}
                    className={clases(
                      "flex cursor-pointer flex-col gap-1 rounded-control border-2 p-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-rojo-600",
                      elegido ? "border-marino-900 bg-gris-100" : "border-transparent hover:bg-gris-100",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-base`}
                      checked={elegido}
                      onChange={() => alCambiarBase(opcion.id)}
                      className="sr-only"
                    />
                    <span className="overflow-hidden rounded-control border border-gris-300">
                      <MiniaturaBase base={opcion.id} />
                    </span>
                    <span className="flex min-h-6 items-center justify-center gap-1 text-center text-xs font-semibold">
                      {elegido ? <Check size={14} weight="bold" aria-hidden="true" /> : null}
                      {opcion.nombre}
                    </span>
                  </label>
                );
              })}
            </div>
          </motion.fieldset>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function ControlesMapa({
  base,
  alCambiarBase,
  alAcercar,
  alAlejar,
  alUbicar,
  buscandoUbicacion,
  className,
}: Props) {
  return (
    // Con el selector abierto, los controles pasan por delante de la hoja inferior.
    <div
      className={clases(
        // Solo los botones capturan el puntero: el resto del mapa sigue libre.
        "pointer-events-none flex flex-col items-end gap-2 *:pointer-events-auto has-[[aria-expanded=true]]:z-40",
        className,
      )}
    >
      <SelectorBase base={base} alCambiarBase={alCambiarBase} />
      <div className="flex flex-col divide-y divide-gris-200 overflow-hidden rounded-control shadow-flotante">
        <button type="button" onClick={alAcercar} aria-label="Acercar el mapa" className={BOTON}>
          <Plus size={20} aria-hidden="true" />
        </button>
        <button type="button" onClick={alAlejar} aria-label="Alejar el mapa" className={BOTON}>
          <Minus size={20} aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        onClick={alUbicar}
        aria-label="Mi ubicación"
        aria-busy={buscandoUbicacion}
        title="Mi ubicación"
        className={clases(BOTON, "rounded-control shadow-flotante")}
      >
        {buscandoUbicacion ? (
          <CircleNotch size={22} aria-hidden="true" className="animate-spin" />
        ) : (
          <Crosshair size={22} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
