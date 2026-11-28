/**
 * Anota en el registro del servidor un fallo que la página resuelve con un
 * mensaje propio. Devuelve `null` para usarlo en `.catch(registrarError)`.
 */
export function registrarError(error: unknown): null {
  console.error(error instanceof Error ? error.message : error);
  return null;
}
