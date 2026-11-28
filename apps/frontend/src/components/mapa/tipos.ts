/**
 * Contrato común de los proveedores de mapa. MapaLibre y MapaGoogle reciben las
 * mismas propiedades, así el resto del sitio no sabe cuál está activo.
 */
import type { Ref } from "react";

/** «estilo-google» es un estilo propio y libre; «google» es Google Maps y necesita clave. */
export type IdBase = "claro" | "estilo-google" | "satelite" | "calles" | "google";

export type PuntoMapa = {
  codigo: string;
  nombre: string | null;
  latitud: number;
  longitud: number;
  /** Color del nivel de riesgo, o el color neutro si no tiene nivel. */
  color: string;
};

export type Posicion = { latitud: number; longitud: number };

/** Acciones que los controles propios piden al mapa. */
export type ControlMapa = {
  acercar: () => void;
  alejar: () => void;
  centrar: (posicion: Posicion, zoom?: number) => void;
  /** Recalcula el tamaño del lienzo cuando cambia el de su contenedor. */
  redimensionar: () => void;
};

export type PropsMapa = {
  puntos: PuntoMapa[];
  seleccionado: PuntoMapa | null;
  alSeleccionar: (codigo: string | null) => void;
  miUbicacion: Posicion | null;
  /** Píxeles tapados por abajo (hoja inferior): el punto elegido queda por encima. */
  margenInferior?: number;
  /**
   * En pantallas estrechas la atribución va abajo a la izquierda, plegada en el
   * botón de información, por encima de la hoja y de los botones inferiores.
   */
  atribucionMovil?: boolean;
  /**
   * Mapa dentro de una página con desplazamiento (ficha): arranca centrado en el
   * punto elegido y pide dos dedos o Ctrl para no atrapar el desplazamiento.
   */
  incrustado?: boolean;
  control?: Ref<ControlMapa>;
};

/** Color de un punto o grupo sin nivel de riesgo: azul claro (token `punto`). */
export const COLOR_NEUTRO = "#2f8fe8";
