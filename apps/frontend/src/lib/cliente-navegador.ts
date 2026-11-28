import type { ErrorApi } from "@farmacia/shared";

/** Error de la API con la forma estándar del backend. */
export class ErrorClienteApi extends Error {
  readonly error: ErrorApi;

  constructor(error: ErrorApi) {
    super(error.mensaje);
    this.name = "ErrorClienteApi";
    this.error = error;
  }
}

let renovacionEnCurso: Promise<boolean> | null = null;

async function renovarSesion(): Promise<boolean> {
  const respuesta = await fetch("/api/v1/auth/renovar", {
    method: "POST",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  return respuesta.ok;
}

/**
 * Petición autenticada desde el navegador. Ante 401 intenta renovar la sesión
 * una vez; si falla, redirige al inicio de sesión del panel.
 */
export async function pedirCliente<T>(ruta: string, init?: RequestInit, reintentar = true): Promise<T> {
  const respuesta = await fetch(`/api/v1${ruta}`, {
    ...init,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (respuesta.status === 401 && reintentar) {
    renovacionEnCurso ??= renovarSesion().finally(() => {
      renovacionEnCurso = null;
    });
    if (await renovacionEnCurso) return pedirCliente<T>(ruta, init, false);

    if (typeof window !== "undefined") {
      const actual = window.location.pathname;
      if (!actual.startsWith("/admin/iniciar-sesion")) {
        const destino = encodeURIComponent(actual);
        /* Fuera del árbol de React: hay que forzar la navegación completa. */
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- sesión expirada
        window.location.assign(`/admin/iniciar-sesion?desde=${destino}`);
      }
    }
    throw new ErrorClienteApi({
      estado: 401,
      codigo: "sesion_invalida",
      mensaje: "La sesión no es válida.",
    });
  }

  const cuerpo: unknown = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    const error = cuerpo as Partial<ErrorApi>;
    throw new ErrorClienteApi({
      estado: error.estado ?? respuesta.status,
      codigo: error.codigo ?? "error",
      mensaje: error.mensaje ?? "No se pudo completar la operación.",
      detalles: error.detalles,
    });
  }

  return cuerpo as T;
}