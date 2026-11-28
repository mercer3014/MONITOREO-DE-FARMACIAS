"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import MapaGL, { AttributionControl, Marker, type MapRef } from "react-map-gl/maplibre";
import { estiloLibre } from "@/components/mapa/bases";

type Props = {
  latitud: number;
  longitud: number;
  alMover: (latitud: number, longitud: number) => void;
  altura?: number;
};

export function MiniMapaAdmin({ latitud, longitud, alMover, altura = 220 }: Props) {
  const mapa = useRef<MapRef>(null);

  useEffect(() => {
    mapa.current?.flyTo({
      center: [longitud, latitud],
      duration: 400,
    });
  }, [latitud, longitud]);

  return (
    <div
      className="overflow-hidden rounded-superficie border border-gris-200"
      style={{ height: altura }}
    >
      <MapaGL
        ref={mapa}
        initialViewState={{
          longitude: longitud,
          latitude: latitud,
          zoom: 16,
        }}
        mapStyle={estiloLibre("claro")}
        workerUrl="/vendor/maplibre/worker.mjs"
        attributionControl={false}
        dragRotate={false}
        pitchWithRotate={false}
        touchPitch={false}
        minZoom={5}
        maxZoom={19}
        onClick={(evento) => {
          const { lat, lng } = evento.lngLat;
          alMover(Math.round(lat * 1e7) / 1e7, Math.round(lng * 1e7) / 1e7);
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <AttributionControl position="bottom-right" compact />
        <Marker
          longitude={longitud}
          latitude={latitud}
          anchor="center"
          draggable
          onDragEnd={(evento) => {
            const { lat, lng } = evento.lngLat;
            alMover(Math.round(lat * 1e7) / 1e7, Math.round(lng * 1e7) / 1e7);
          }}
        >
          <span className="flex size-11 items-center justify-center" aria-hidden="true">
            <span className="size-5 rounded-pleno border-[2.5px] border-blanco bg-punto" />
          </span>
        </Marker>
      </MapaGL>
    </div>
  );
}
