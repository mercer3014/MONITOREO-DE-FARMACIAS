"use client";

/**
 * Punto de entrada del mapa. Elige el proveedor según el mapa base y lo carga
 * solo en el navegador (ambos necesitan `window`).
 */
import dynamic from "next/dynamic";
import { CLAVE_GOOGLE } from "./bases";
import type { IdBase, PropsMapa } from "./tipos";

function CargandoMapa() {
  return (
    <div role="status" className="flex size-full items-center justify-center bg-gris-100">
      <p className="text-sm text-gris-600">Cargando el mapa…</p>
    </div>
  );
}

const MapaLibre = dynamic(() => import("./MapaLibre"), { ssr: false, loading: CargandoMapa });
const MapaGoogle = dynamic(() => import("./MapaGoogle"), { ssr: false, loading: CargandoMapa });

export function VistaMapa({ base, ...resto }: PropsMapa & { base: IdBase }) {
  if (base === "google" && CLAVE_GOOGLE) return <MapaGoogle {...resto} />;
  return <MapaLibre base={base} {...resto} />;
}
