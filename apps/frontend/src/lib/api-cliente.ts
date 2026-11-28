import "server-only";
import { urlApiInterna } from "./config";

/** La API respondió con un código de error. */
export class ErrorDeApi extends Error {
  constructor(
    public readonly estado: number,
    ruta: string,
  ) {
    super(`La API respondió ${estado} en ${ruta}`);
    this.name = "ErrorDeApi";
  }
}

/** No hubo respuesta (red caída, tiempo agotado) o el servidor falló. */
export class ApiNoDisponible extends Error {
  constructor(ruta: string, causa?: unknown) {
    super(`La API no está disponible en ${ruta}`, { cause: causa });
    this.name = "ApiNoDisponible";
  }
}

const TIEMPO_MAXIMO_MS = 6000;

/** GET contra `/api/v1`. Devuelve el JSON sin validar: lo valida cada servicio. */
export async function pedirApi(ruta: string): Promise<unknown> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${urlApiInterna()}/api/v1${ruta}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });
  } catch (causa) {
    throw new ApiNoDisponible(ruta, causa);
  }
  if (respuesta.status >= 500) throw new ApiNoDisponible(ruta);
  if (!respuesta.ok) throw new ErrorDeApi(respuesta.status, ruta);
  return respuesta.json();
}

/**
 * RESPALDO-DEV: quitar cuando el backend esté listo.
 * Solo es cierto con `next dev`; en compilación y producción siempre es falso.
 */
export function permiteRespaldo(error: unknown, { incluye404 }: { incluye404: boolean }): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  if (error instanceof ApiNoDisponible) return true;
  // Un 404 en un listado significa que la ruta todavía no existe en el backend.
  return incluye404 && error instanceof ErrorDeApi && error.estado === 404;
}
