"use client";

/**
 * Proveedor opcional. Solo se carga si existe NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.
 */
import { APIProvider, Map, Marker, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useImperativeHandle, useMemo, useState, type Ref } from "react";
import { CENTRO_CIUDAD, ZOOM_INICIAL } from "@/lib/config";
import { agrupar } from "./agrupar";
import { CLAVE_GOOGLE } from "./bases";
import { COLOR_NEUTRO, type ControlMapa, type PropsMapa, type PuntoMapa } from "./tipos";

const ZOOM_DETALLE = 16;

function circulo(color: string, radio: number, borde: number) {
  const lado = radio * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}"><circle cx="${radio}" cy="${radio}" r="${radio - borde / 2}" fill="${color}" stroke="#ffffff" stroke-width="${borde}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function anillo() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="18" fill="none" stroke="#ffffff" stroke-width="7"/><circle cx="24" cy="24" r="18" fill="none" stroke="#07152a" stroke-width="3"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function Control({ control }: { control?: Ref<ControlMapa> }) {
  const mapa = useMap();
  useImperativeHandle(
    control,
    () => ({
      acercar: () => mapa?.setZoom((mapa.getZoom() ?? ZOOM_INICIAL) + 1),
      alejar: () => mapa?.setZoom((mapa.getZoom() ?? ZOOM_INICIAL) - 1),
      centrar: ({ latitud, longitud }, zoom = ZOOM_DETALLE) => {
        mapa?.panTo({ lat: latitud, lng: longitud });
        mapa?.setZoom(zoom);
      },
      // Google Maps observa su contenedor y se redimensiona solo.
      redimensionar: () => {},
    }),
    [mapa],
  );
  return null;
}

function Seguir({
  seleccionado,
  margenInferior,
}: {
  seleccionado: PuntoMapa | null;
  margenInferior: number;
}) {
  const mapa = useMap();
  const latitud = seleccionado?.latitud;
  const longitud = seleccionado?.longitud;
  useEffect(() => {
    if (!mapa || latitud === undefined || longitud === undefined) return;
    mapa.setZoom(Math.max(mapa.getZoom() ?? ZOOM_INICIAL, ZOOM_DETALLE));
    mapa.panTo({ lat: latitud, lng: longitud });
    if (margenInferior) mapa.panBy(0, margenInferior / 2);
  }, [mapa, latitud, longitud, margenInferior]);
  return null;
}

function Puntos({
  puntos,
  seleccionado,
  alSeleccionar,
  miUbicacion,
  zoom,
}: Pick<PropsMapa, "puntos" | "seleccionado" | "alSeleccionar" | "miUbicacion"> & {
  zoom: number;
}) {
  const mapa = useMap();
  const nucleo = useMapsLibrary("core");
  const grupos = useMemo(() => agrupar(puntos, zoom), [puntos, zoom]);
  if (!nucleo) return null;

  const icono = (url: string, radio: number) => ({ url, anchor: new nucleo.Point(radio, radio) });

  return (
    <>
      {grupos.map((grupo) => {
        const posicion = { lat: grupo.latitud, lng: grupo.longitud };
        if (grupo.puntos.length === 1) {
          const punto = grupo.puntos[0];
          return (
            <Marker
              key={grupo.clave}
              position={posicion}
              title={punto.nombre ?? punto.codigo}
              icon={icono(circulo(punto.color, 11, 3), 11)}
              onClick={() => alSeleccionar(punto.codigo)}
            />
          );
        }
        const cantidad = grupo.puntos.length;
        const radio = cantidad >= 100 ? 36 : cantidad >= 50 ? 30 : cantidad >= 10 ? 26 : 22;
        return (
          <Marker
            key={grupo.clave}
            position={posicion}
            title={`${cantidad} farmacias`}
            icon={icono(circulo(COLOR_NEUTRO, radio, 3), radio)}
            label={{
              text: String(cantidad),
              color: "#ffffff",
              fontWeight: "700",
              fontSize: "19px",
            }}
            onClick={() => {
              mapa?.panTo(posicion);
              mapa?.setZoom((mapa.getZoom() ?? ZOOM_INICIAL) + 2);
            }}
          />
        );
      })}
      {seleccionado ? (
        <Marker
          position={{ lat: seleccionado.latitud, lng: seleccionado.longitud }}
          icon={icono(anillo(), 24)}
          clickable={false}
          zIndex={1000}
        />
      ) : null}
      {miUbicacion ? (
        <Marker
          position={{ lat: miUbicacion.latitud, lng: miUbicacion.longitud }}
          title="Tu ubicación"
          icon={icono(circulo("#b3121f", 10, 4), 10)}
          zIndex={1001}
        />
      ) : null}
    </>
  );
}

export default function MapaGoogle({
  puntos,
  seleccionado,
  alSeleccionar,
  miUbicacion,
  margenInferior = 0,
  incrustado = false,
  control,
}: PropsMapa) {
  const [zoom, setZoom] = useState<number>(ZOOM_INICIAL);
  return (
    <APIProvider apiKey={CLAVE_GOOGLE} language="es" region="BO">
      <Map
        defaultCenter={{ lat: CENTRO_CIUDAD.latitud, lng: CENTRO_CIUDAD.longitud }}
        defaultZoom={ZOOM_INICIAL}
        gestureHandling={incrustado ? "cooperative" : "greedy"}
        disableDefaultUI
        clickableIcons={false}
        onClick={() => alSeleccionar(null)}
        onZoomChanged={(evento) => setZoom(evento.detail.zoom)}
        style={{ width: "100%", height: "100%" }}
      >
        <Control control={control} />
        <Seguir seleccionado={seleccionado} margenInferior={margenInferior} />
        <Puntos
          puntos={puntos}
          seleccionado={seleccionado}
          alSeleccionar={alSeleccionar}
          miUbicacion={miUbicacion}
          zoom={zoom}
        />
      </Map>
    </APIProvider>
  );
}
