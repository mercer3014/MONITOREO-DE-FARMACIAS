import type { CampoAdicional, ValorCampo } from "@farmacia/shared";

export function valoresInicialesCampos(campos: ValorCampo[] | undefined): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const campo of campos ?? []) mapa[campo.codigo] = campo.valor ?? "";
  return mapa;
}

/** Solo los códigos que cambiaron. En un alta no se envían vacíos; al editar, vacío borra. */
export function cambiosDeCampos(
  definiciones: readonly CampoAdicional[],
  originales: Record<string, string>,
  actuales: Record<string, string>,
  alta: boolean,
): Record<string, string | null> | undefined {
  const cambios: Record<string, string | null> = {};
  for (const campo of definiciones) {
    if (!campo.activo) continue;
    const actual = (actuales[campo.codigo] ?? "").trim();
    const original = (originales[campo.codigo] ?? "").trim();
    if (alta) {
      if (actual) cambios[campo.codigo] = actual;
      continue;
    }
    if (actual === original) continue;
    cambios[campo.codigo] = actual === "" ? null : actual;
  }
  return Object.keys(cambios).length > 0 ? cambios : undefined;
}
