import type { GuardarRol, PermisoInfo, RolAdmin } from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";

export function listarRoles(): Promise<RolAdmin[]> {
  return pedirCliente("/admin/roles");
}

export function listarPermisos(): Promise<PermisoInfo[]> {
  return pedirCliente("/admin/permisos");
}

export function crearRol(datos: GuardarRol): Promise<unknown> {
  return pedirCliente("/admin/roles", { method: "POST", body: JSON.stringify(datos) });
}

export function actualizarRol(id: number, datos: GuardarRol): Promise<unknown> {
  return pedirCliente(`/admin/roles/${id}`, { method: "PUT", body: JSON.stringify(datos) });
}

export function eliminarRol(id: number): Promise<unknown> {
  return pedirCliente(`/admin/roles/${id}`, { method: "DELETE" });
}
