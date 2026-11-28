export function cambiosDe(
  antes: Record<string, unknown>,
  despues: Record<string, unknown>,
): Record<string, { antes: unknown; despues: unknown }> {
  const salida: Record<string, { antes: unknown; despues: unknown }> = {};
  for (const clave of Object.keys(despues)) {
    if (JSON.stringify(antes[clave]) !== JSON.stringify(despues[clave])) {
      salida[clave] = { antes: antes[clave] ?? null, despues: despues[clave] ?? null };
    }
  }
  return salida;
}
