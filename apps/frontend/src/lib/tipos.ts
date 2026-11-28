/**
 * Formas de las respuestas que `@farmacia/shared` todavía no define
 * (estadísticas y catálogos). Los servicios convierten lo que llegue de la API
 * a estos tipos.
 */

export type ConteoCaracteristica = {
  codigo: string;
  nombre: string;
  si: number;
  no: number;
  sinDato: number;
};

export type Estadisticas = {
  farmacias: number;
  conNombre: number;
  caracteristicas: ConteoCaracteristica[];
};

export type CaracteristicaCatalogo = { codigo: string; nombre: string };

export type NivelRiesgo = { codigo: string; nombre: string; color: string };

export type Catalogos = {
  caracteristicas: CaracteristicaCatalogo[];
  nivelesRiesgo: NivelRiesgo[];
};
