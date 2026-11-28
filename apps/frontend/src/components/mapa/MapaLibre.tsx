"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource } from "maplibre-gl";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import MapaGL, {
  AttributionControl,
  Layer,
  Marker,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import { CENTRO_CIUDAD, ZOOM_INICIAL } from "@/lib/config";
import { CURVA_SALIDA, DURACION } from "@/lib/movimiento";
import { agregarIconosGoogle } from "./estilos/estilo-google";
import { MarcaSeleccion, MarcaUbicacion } from "./Marcadores";
import { COLOR_NEUTRO, type IdBase, type PropsMapa } from "./tipos";
import { useEstiloMapa } from "./useEstiloMapa";

const FUENTE = "farmacias";
const CAPAS_INTERACTIVAS = ["grupos", "puntos-toque"];
const ZOOM_DETALLE = 16;
/** Radio de cada grupo según cuántas farmacias reúne. */
const RADIOS_GRUPO = { base: 19, desde10: 23, desde50: 28, desde100: 34 };
/** Anillo tenue por fuera del borde blanco: separa el punto de los mapas claros. */
const COLOR_HALO = "#07152a";
const BORDE_GRUPO = 3;
const BORDE_PUNTO = 2.5;

const TEXTOS_ES = {
  "AttributionControl.ToggleAttribution": "Mostrar u ocultar la atribución",
  "AttributionControl.MapFeedback": "Informar un problema del mapa",
  "Map.Title": "Mapa de farmacias. Usa las flechas para moverte y más o menos para acercar.",
  "Marker.Title": "Marcador del mapa",
  "CooperativeGesturesHandler.WindowsHelpText": "Mantén Ctrl y usa la rueda para acercar",
  "CooperativeGesturesHandler.MacHelpText": "Mantén ⌘ y desplaza para acercar",
  "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
};

type Vista = { longitude: number; latitude: number; zoom: number };

/* GeoJSON mínimo: `@types/geojson` no es una dependencia directa del frontend. */
type Punto = { type: "Point"; coordinates: [number, number] };
type DatosFuente = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: Punto;
    properties: { codigo: string; color: string };
  }>;
};

/** Se conserva entre montajes para volver al mismo encuadre. Solo existe en el navegador. */
let ultimaVista: Vista = {
  longitude: CENTRO_CIUDAD.longitud,
  latitude: CENTRO_CIUDAD.latitud,
  zoom: ZOOM_INICIAL,
};

export default function MapaLibre({
  base,
  puntos,
  seleccionado,
  alSeleccionar,
  miUbicacion,
  margenInferior = 0,
  atribucionMovil = false,
  incrustado = false,
  control,
}: PropsMapa & { base: IdBase }) {
  const mapa = useRef<MapRef>(null);
  const sinMovimiento = useReducedMotion();
  const [cargado, setCargado] = useState(false);
  const [aparicion, setAparicion] = useState(0);
  const [cursor, setCursor] = useState("");
  const { estilo, fallo } = useEstiloMapa(base);

  // Next.js conserva las páginas ocultas y destruye el mapa al ocultarlas:
  // al volver hace falta una instancia nueva.
  const [generacion, setGeneracion] = useState(0);
  useEffect(
    () => () => {
      setCargado(false);
      setGeneracion((n) => n + 1);
    },
    [],
  );

  const datos = useMemo<DatosFuente>(
    () => ({
      type: "FeatureCollection",
      features: puntos.map((p) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.longitud, p.latitud] },
        properties: { codigo: p.codigo, color: p.color },
      })),
    }),
    [puntos],
  );

  // Aparición de los marcadores al cargar el mapa.
  useEffect(() => {
    if (!cargado) return;
    const animacion = animate(0, 1, {
      duration: sinMovimiento ? 0 : DURACION.lenta * 1.6,
      ease: CURVA_SALIDA,
      onUpdate: setAparicion,
    });
    return () => animacion.stop();
  }, [cargado, sinMovimiento]);

  useImperativeHandle(
    control,
    () => ({
      acercar: () => mapa.current?.zoomIn(),
      alejar: () => mapa.current?.zoomOut(),
      centrar: ({ latitud, longitud }, zoom = ZOOM_DETALLE) =>
        mapa.current?.flyTo({ center: [longitud, latitud], zoom }),
      redimensionar: () => mapa.current?.getMap().resize(),
    }),
    [],
  );

  const codigo = seleccionado?.codigo;
  const latitud = seleccionado?.latitud;
  const longitud = seleccionado?.longitud;
  useEffect(() => {
    const instancia = mapa.current;
    if (!cargado || !instancia || latitud === undefined || longitud === undefined) return;
    // MapLibre omite la transición si el sistema pide menos movimiento.
    instancia.easeTo({
      center: [longitud, latitud],
      zoom: Math.max(instancia.getZoom(), ZOOM_DETALLE),
      offset: [0, -margenInferior / 2],
      duration: 700,
    });
  }, [cargado, codigo, latitud, longitud, margenInferior]);

  async function alPulsar(evento: MapLayerMouseEvent) {
    const elemento = evento.features?.[0];
    if (!elemento) {
      alSeleccionar(null);
      return;
    }
    const propiedades = elemento.properties;
    if (propiedades.cluster) {
      const fuente = mapa.current?.getMap().getSource(FUENTE) as GeoJSONSource | undefined;
      if (!fuente) return;
      const zoom = await fuente.getClusterExpansionZoom(propiedades.cluster_id as number);
      const [lng, lat] = (elemento.geometry as Punto).coordinates;
      mapa.current?.easeTo({ center: [lng, lat], zoom: zoom + 0.4, duration: 600 });
      return;
    }
    alSeleccionar(propiedades.codigo as string);
  }

  return (
    <MapaGL
      key={generacion}
      ref={mapa}
      initialViewState={
        incrustado && seleccionado
          ? {
              longitude: seleccionado.longitud,
              latitude: seleccionado.latitud,
              zoom: ZOOM_DETALLE,
            }
          : ultimaVista
      }
      cooperativeGestures={incrustado}
      mapStyle={estilo}
      // Cada cambio de mapa recarga el estilo completo. La fuente y las capas de
      // farmacias se pierden y <Source>/<Layer> las vuelven a añadir cuando el
      // estilo nuevo termina de cargar (eventos `style.load` y `styledata`).
      styleDiffing={false}
      onStyleData={(evento) => {
        if (base === "estilo-google") agregarIconosGoogle(evento.target);
      }}
      workerUrl="/vendor/maplibre/worker.mjs"
      locale={TEXTOS_ES}
      attributionControl={false}
      interactiveLayerIds={CAPAS_INTERACTIVAS}
      cursor={cursor || undefined}
      dragRotate={false}
      pitchWithRotate={false}
      touchPitch={false}
      maxZoom={19}
      minZoom={5}
      onLoad={() => setCargado(true)}
      onClick={alPulsar}
      onMouseEnter={() => setCursor("pointer")}
      onMouseLeave={() => setCursor("")}
      onMoveEnd={(evento) => {
        if (incrustado) return;
        const { longitude, latitude, zoom } = evento.viewState;
        ultimaVista = { longitude, latitude, zoom };
      }}
      style={{ width: "100%", height: "100%" }}
    >
      <AttributionControl
        key={atribucionMovil ? "movil" : "escritorio"}
        position={atribucionMovil ? "bottom-left" : "bottom-right"}
        compact={atribucionMovil || undefined}
      />

      <Source
        id={FUENTE}
        type="geojson"
        data={datos}
        cluster
        clusterRadius={48}
        clusterMaxZoom={14}
      >
        <Layer
          id="grupos-halo"
          type="circle"
          filter={["has", "point_count"]}
          paint={{
            "circle-color": COLOR_HALO,
            "circle-radius": [
              "step",
              ["get", "point_count"],
              (RADIOS_GRUPO.base + BORDE_GRUPO + 1) * aparicion,
              10,
              (RADIOS_GRUPO.desde10 + BORDE_GRUPO + 1) * aparicion,
              50,
              (RADIOS_GRUPO.desde50 + BORDE_GRUPO + 1) * aparicion,
              100,
              (RADIOS_GRUPO.desde100 + BORDE_GRUPO + 1) * aparicion,
            ],
            "circle-opacity": 0.3 * aparicion,
          }}
        />
        <Layer
          id="grupos"
          type="circle"
          filter={["has", "point_count"]}
          paint={{
            "circle-color": COLOR_NEUTRO,
            "circle-radius": [
              "step",
              ["get", "point_count"],
              RADIOS_GRUPO.base * aparicion,
              10,
              RADIOS_GRUPO.desde10 * aparicion,
              50,
              RADIOS_GRUPO.desde50 * aparicion,
              100,
              RADIOS_GRUPO.desde100 * aparicion,
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": BORDE_GRUPO,
            "circle-opacity": aparicion,
            "circle-stroke-opacity": aparicion,
          }}
        />
        <Layer
          id="grupos-numero"
          type="symbol"
          filter={["has", "point_count"]}
          layout={{
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": ["Noto Sans Bold"],
            // 19 px en negrita: texto grande, legible en blanco sobre el azul claro.
            "text-size": 19,
            "text-allow-overlap": true,
          }}
          paint={{ "text-color": "#ffffff", "text-opacity": aparicion }}
        />
        <Layer
          id="puntos-halo"
          type="circle"
          filter={["!", ["has", "point_count"]]}
          paint={{
            "circle-color": COLOR_HALO,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              11,
              (6 + BORDE_PUNTO + 1) * aparicion,
              17,
              (11 + BORDE_PUNTO + 1) * aparicion,
            ],
            "circle-opacity": 0.3 * aparicion,
          }}
        />
        <Layer
          id="puntos"
          type="circle"
          filter={["!", ["has", "point_count"]]}
          paint={{
            "circle-color": ["get", "color"],
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              11,
              6 * aparicion,
              17,
              11 * aparicion,
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": BORDE_PUNTO,
            "circle-opacity": aparicion,
            "circle-stroke-opacity": aparicion,
          }}
        />
        {/* Área invisible de 44 px para tocar cada punto con el dedo. */}
        <Layer
          id="puntos-toque"
          type="circle"
          filter={["!", ["has", "point_count"]]}
          paint={{ "circle-radius": 22, "circle-opacity": 0 }}
        />
      </Source>

      {seleccionado ? (
        <Marker
          key={seleccionado.codigo}
          longitude={seleccionado.longitud}
          latitude={seleccionado.latitud}
          anchor="center"
          style={{ pointerEvents: "none" }}
        >
          <MarcaSeleccion color={seleccionado.color} />
        </Marker>
      ) : null}

      {miUbicacion ? (
        <Marker
          longitude={miUbicacion.longitud}
          latitude={miUbicacion.latitud}
          anchor="center"
        >
          <MarcaUbicacion />
        </Marker>
      ) : null}

      {fallo ? (
        <p
          role="alert"
          className="absolute top-1/2 left-1/2 z-10 w-64 max-w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-superficie bg-marino-900 p-3 text-center text-sm text-blanco shadow-flotante"
        >
          No se pudo cargar «Estilo Google». Elige otro mapa y vuelve a intentarlo.
        </p>
      ) : null}
    </MapaGL>
  );
}
