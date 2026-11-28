import type { EntradaBitacora, Paginado } from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";

export type FiltroBitacoraCliente = {
  usuarioId?: string;
  accion?: string;
  desde?: string;
  hasta?: string;
  pagina?: number;
  porPagina?: number;
};

export function listarBitacora(filtro: FiltroBitacoraCliente = {}): Promise<Paginado<EntradaBitacora>> {
  const params = new URLSearchParams();
  if (filtro.usuarioId) params.set("usuarioId", filtro.usuarioId);
  if (filtro.accion) params.set("accion", filtro.accion);
  if (filtro.desde) params.set("desde", filtro.desde);
  if (filtro.hasta) params.set("hasta", filtro.hasta);
  params.set("pagina", String(filtro.pagina ?? 1));
  params.set("porPagina", String(filtro.porPagina ?? 50));
  return pedirCliente(`/admin/bitacora?${params}`);
}

export async function listarAccionesBitacora(): Promise<string[]> {
  const cuerpo = await pedirCliente<unknown>("/admin/bitacora/acciones");
  if (Array.isArray(cuerpo)) return cuerpo.filter((item): item is string => typeof item === "string");
  return [];
}
