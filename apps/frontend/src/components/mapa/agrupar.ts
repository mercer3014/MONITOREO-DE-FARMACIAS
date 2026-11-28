import type { PuntoMapa } from "./tipos";

export type Grupo = {
  clave: string;
  latitud: number;
  longitud: number;
  puntos: PuntoMapa[];
};

const CELDA_PX = 64;
const ZOOM_SIN_GRUPOS = 15;

/**
 * Agrupación por rejilla para el proveedor Google (MapLibre trae la suya).
 * Proyecta a píxeles Web Mercator y junta los puntos de una misma celda.
 */
export function agrupar(puntos: PuntoMapa[], zoom: number): Grupo[] {
  if (zoom >= ZOOM_SIN_GRUPOS) {
    return puntos.map((p) => ({
      clave: p.codigo,
      latitud: p.latitud,
      longitud: p.longitud,
      puntos: [p],
    }));
  }
  const escala = 256 * 2 ** Math.floor(zoom);
  const celdas = new Map<string, PuntoMapa[]>();
  for (const p of puntos) {
    const seno = Math.sin((p.latitud * Math.PI) / 180);
    const x = ((p.longitud + 180) / 360) * escala;
    const y = (0.5 - Math.log((1 + seno) / (1 - seno)) / (4 * Math.PI)) * escala;
    const clave = `${Math.floor(x / CELDA_PX)}:${Math.floor(y / CELDA_PX)}`;
    const celda = celdas.get(clave);
    if (celda) celda.push(p);
    else celdas.set(clave, [p]);
  }
  return [...celdas].map(([clave, grupo]) => ({
    clave: grupo.length === 1 ? grupo[0].codigo : clave,
    latitud: grupo.reduce((s, p) => s + p.latitud, 0) / grupo.length,
    longitud: grupo.reduce((s, p) => s + p.longitud, 0) / grupo.length,
    puntos: grupo,
  }));
}
