import type {
  ActualizarFarmacia,
  CrearFarmacia,
  EstadoFarmacia,
  FarmaciaAdmin,
  Paginado,
  ResumenAdmin,
} from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";

export type FarmaciaCercana = {
  codigo: string;
  nombre: string | null;
  latitud: number;
  longitud: number;
  distanciaMetros: number;
};

export type FarmaciaCreada = FarmaciaAdmin & { cercanas: FarmaciaCercana[] };

export type FiltroAdmin = {
  q?: string;
  estado?: EstadoFarmacia;
  pagina?: number;
  porPagina?: number;
};

function consulta(filtro: FiltroAdmin): string {
  const params = new URLSearchParams();
  if (filtro.q?.trim()) params.set("q", filtro.q.trim());
  if (filtro.estado) params.set("estado", filtro.estado);
  params.set("pagina", String(filtro.pagina ?? 1));
  params.set("porPagina", String(filtro.porPagina ?? 50));
  return params.toString();
}

export function obtenerResumen(): Promise<ResumenAdmin> {
  return pedirCliente("/admin/resumen");
}

export function listarFarmacias(filtro: FiltroAdmin = {}): Promise<Paginado<FarmaciaAdmin>> {
  return pedirCliente(`/admin/farmacias?${consulta(filtro)}`);
}

export function obtenerFarmacia(id: string): Promise<FarmaciaAdmin> {
  return pedirCliente(`/admin/farmacias/${id}`);
}

export function crearFarmacia(datos: CrearFarmacia): Promise<FarmaciaCreada> {
  return pedirCliente("/admin/farmacias", {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function actualizarFarmacia(id: string, datos: ActualizarFarmacia): Promise<FarmaciaAdmin> {
  return pedirCliente(`/admin/farmacias/${id}`, {
    method: "PATCH",
    body: JSON.stringify(datos),
  });
}

export function eliminarFarmacia(id: string): Promise<void> {
  return pedirCliente(`/admin/farmacias/${id}`, { method: "DELETE" });
}