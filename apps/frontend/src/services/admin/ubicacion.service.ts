import type { OrigenCoordenada } from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";
import type { FarmaciaCercana } from "./farmacia.service";

export type UbicacionResuelta = {
  latitud: number;
  longitud: number;
  origen: OrigenCoordenada;
  fueraDeBolivia: boolean;
  urlResuelta?: string;
  cercanas: FarmaciaCercana[];
};

export function resolverUbicacion(texto: string): Promise<UbicacionResuelta> {
  return pedirCliente("/admin/ubicaciones/resolver", {
    method: "POST",
    body: JSON.stringify({ texto }),
  });
}