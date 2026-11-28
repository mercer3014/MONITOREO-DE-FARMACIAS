import type { ActualizarUsuario, CrearUsuario, Paginado, UsuarioAdmin } from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";

export function listarUsuarios(filtro: {
  q?: string;
  pagina?: number;
  porPagina?: number;
} = {}): Promise<Paginado<UsuarioAdmin>> {
  const params = new URLSearchParams();
  if (filtro.q?.trim()) params.set("q", filtro.q.trim());
  params.set("pagina", String(filtro.pagina ?? 1));
  params.set("porPagina", String(filtro.porPagina ?? 20));
  return pedirCliente(`/admin/usuarios?${params}`);
}

export function crearUsuario(datos: CrearUsuario): Promise<unknown> {
  return pedirCliente("/admin/usuarios", { method: "POST", body: JSON.stringify(datos) });
}

export function actualizarUsuario(id: string, datos: ActualizarUsuario): Promise<unknown> {
  return pedirCliente(`/admin/usuarios/${id}`, {
    method: "PATCH",
    body: JSON.stringify(datos),
  });
}

export function restablecerContrasena(id: string, contrasena: string): Promise<unknown> {
  return pedirCliente(`/admin/usuarios/${id}/restablecer-contrasena`, {
    method: "POST",
    body: JSON.stringify({ contrasena }),
  });
}

export function desbloquearUsuario(id: string): Promise<unknown> {
  return pedirCliente(`/admin/usuarios/${id}/desbloquear`, { method: "POST" });
}
