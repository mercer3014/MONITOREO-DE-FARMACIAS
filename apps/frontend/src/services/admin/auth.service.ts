import type { ErrorApi, InicioSesion, Rol } from "@farmacia/shared";
import { ErrorClienteApi, pedirCliente } from "@/lib/cliente-navegador";

export type UsuarioPanel = {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
};

/** El inicio de sesión no debe intentar renovar ante un 401 de credenciales inválidas. */
export async function iniciarSesion(datos: InicioSesion): Promise<{ usuario: UsuarioPanel }> {
  const respuesta = await fetch("/api/v1/auth/iniciar-sesion", {
    method: "POST",
    credentials: "same-origin",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  const cuerpo: unknown = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = cuerpo as Partial<ErrorApi>;
    throw new ErrorClienteApi({
      estado: error.estado ?? respuesta.status,
      codigo: error.codigo ?? "error",
      mensaje: error.mensaje ?? "No se pudo iniciar sesión.",
    });
  }
  return cuerpo as { usuario: UsuarioPanel };
}

export function cerrarSesion(): Promise<void> {
  return pedirCliente("/auth/cerrar-sesion", { method: "POST" });
}

export function usuarioActual(): Promise<{ usuario: UsuarioPanel }> {
  return pedirCliente("/auth/yo");
}