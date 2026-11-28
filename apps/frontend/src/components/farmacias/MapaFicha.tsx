"use client";

import { Minus, Plus } from "@phosphor-icons/react";
import { useRef } from "react";
import { BASE_INICIAL } from "@/components/mapa/bases";
import { COLOR_NEUTRO, type ControlMapa, type PuntoMapa } from "@/components/mapa/tipos";
import { VistaMapa } from "@/components/mapa/VistaMapa";
import { Boton } from "@/components/ui/Boton";
import { colorSeguro } from "@/lib/formato";

type Props = {
  codigo: string;
  nombre: string | null;
  latitud: number;
  longitud: number;
  color: string | null;
};

const SIN_ACCION = () => {};

/** Mapa pequeño de la página de una farmacia. */
export function MapaFicha({ codigo, nombre, latitud, longitud, color }: Props) {
  const mapa = useRef<ControlMapa>(null);
  const punto: PuntoMapa = {
    codigo,
    nombre,
    latitud,
    longitud,
    color: colorSeguro(color) ?? COLOR_NEUTRO,
  };

  return (
    <div className="relative isolate h-[22rem] overflow-hidden rounded-superficie border border-gris-200 lg:h-[32rem]">
      <VistaMapa
        base={BASE_INICIAL}
        control={mapa}
        puntos={[punto]}
        seleccionado={punto}
        alSeleccionar={SIN_ACCION}
        miUbicacion={null}
        incrustado
      />
      <div className="absolute top-2 right-2 flex flex-col gap-1">
        <Boton
          variante="secundario"
          tamano="icono"
          className="shadow-flotante"
          aria-label="Acercar el mapa"
          onClick={() => mapa.current?.acercar()}
        >
          <Plus size={20} aria-hidden="true" />
        </Boton>
        <Boton
          variante="secundario"
          tamano="icono"
          className="shadow-flotante"
          aria-label="Alejar el mapa"
          onClick={() => mapa.current?.alejar()}
        >
          <Minus size={20} aria-hidden="true" />
        </Boton>
      </div>
    </div>
  );
}
