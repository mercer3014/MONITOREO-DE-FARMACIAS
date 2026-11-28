import {
  CODIGOS_PERMISO,
  type CambiarMiContrasena,
  type CodigoPermiso,
  type ErrorApi,
  type InicioSesion,
  type Rol,
  type SesionUsuario,
} from "@farmacia/shared";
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

export async function usuarioActual(): Promise<SesionUsuario> {
  return normalizarSesion(await pedirCliente<unknown>("/auth/yo"));
}

export function cambiarMiContrasena(datos: CambiarMiContrasena): Promise<void> {
  return pedirCliente("/auth/cambiar-contrasena", {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

/**
 * Acepta `SesionUsuario` en la raíz o envuelto en `{ usuario }`.
 * Si la respuesta todavía no trae `permisos` (API anterior), conserva el acceso
 * al panel de farmacias según el rol, para no dejar el panel en blanco.
 */
export function normalizarSesion(cuerpo: unknown): SesionUsuario {
  const raiz =
    esRegistro(cuerpo) && esRegistro(cuerpo.usuario) && typeof cuerpo.usuario.correo === "string"
      ? cuerpo.usuario
      : cuerpo;
  if (!esRegistro(raiz) || typeof raiz.correo !== "string" || typeof raiz.nombre !== "string") {
    throw new ErrorClienteApi({
      estado: 502,
      codigo: "respuesta_inesperada",
      mensaje: "No se pudo leer la sesión.",
    });
  }
  const rol = typeof raiz.rol === "string" ? raiz.rol : "";
  return {
    id: typeof raiz.id === "string" ? raiz.id : "",
    correo: raiz.correo,
    nombre: raiz.nombre,
    rol,
    permisos: permisosDe(raiz.permisos, rol),
    debeCambiarContrasena: raiz.debeCambiarContrasena === true,
  };
}

function permisosDe(valor: unknown, rol: string): CodigoPermiso[] {
  if (Array.isArray(valor)) {
    return valor.filter(
      (item): item is CodigoPermiso =>
        typeof item === "string" && (CODIGOS_PERMISO as readonly string[]).includes(item),
    );
  }
  if (rol === "administrador") return [...CODIGOS_PERMISO];
  if (rol === "editor") return ["farmacias.ver", "farmacias.crear", "farmacias.editar"];
  return ["farmacias.ver"];
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}