import { pedirCliente } from "@/lib/cliente-navegador";
import type { CaracteristicaCatalogo, NivelRiesgo } from "@/lib/tipos";

export type CatalogosPublicos = {
  caracteristicas: CaracteristicaCatalogo[];
  nivelesRiesgo: NivelRiesgo[];
};

/** Los mismos catálogos que el sitio público; el panel los reutiliza para los formularios. */
export function obtenerCatalogos(): Promise<CatalogosPublicos> {
  return pedirCliente("/publico/catalogos");
}