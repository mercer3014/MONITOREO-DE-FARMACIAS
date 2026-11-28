import type { FeatureFarmacia } from "@farmacia/shared";
import { normalizar } from "./formato";
import type { CaracteristicaCatalogo } from "./tipos";

export type FiltroValor = "todas" | "si" | "no" | "sinDato";

/** Código de característica → opción elegida. Lo que no aparece equivale a «todas». */
export type Filtros = Record<string, FiltroValor>;

/** Una característica que el punto no trae cuenta como «sin dato». */
export function claveValor(farmacia: FeatureFarmacia, codigo: string): Exclude<FiltroValor, "todas"> {
  const valor = farmacia.properties.caracteristicas.find((c) => c.codigo === codigo)?.valor;
  if (valor === true) return "si";
  if (valor === false) return "no";
  return "sinDato";
}

export function coincideTexto(farmacia: FeatureFarmacia, texto: string): boolean {
  const buscado = normalizar(texto);
  if (!buscado) return true;
  const { nombre, codigo } = farmacia.properties;
  return normalizar(`${nombre ?? ""} ${codigo}`).includes(buscado);
}

export function filtrar(
  farmacias: FeatureFarmacia[],
  texto: string,
  filtros: Filtros,
): FeatureFarmacia[] {
  const activos = Object.entries(filtros).filter(([, valor]) => valor !== "todas");
  return farmacias.filter(
    (f) =>
      coincideTexto(f, texto) &&
      activos.every(([codigo, valor]) => claveValor(f, codigo) === valor),
  );
}

/**
 * Características disponibles para filtrar: las del catálogo más las que traigan
 * los puntos, sin repetir.
 */
export function caracteristicasDisponibles(
  farmacias: FeatureFarmacia[],
  catalogo: CaracteristicaCatalogo[],
): CaracteristicaCatalogo[] {
  const todas = new Map(catalogo.map((c) => [c.codigo, c.nombre]));
  for (const f of farmacias) {
    for (const c of f.properties.caracteristicas) {
      if (!todas.has(c.codigo)) todas.set(c.codigo, c.nombre);
    }
  }
  return [...todas].map(([codigo, nombre]) => ({ codigo, nombre }));
}
