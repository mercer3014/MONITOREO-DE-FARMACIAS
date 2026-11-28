/** Código de campo o rol a partir de una etiqueta: minúsculas, números y guion bajo. */
export function codigoDesdeEtiqueta(texto: string): string {
  const base = texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_")
    .slice(0, 60);
  if (!base) return "";
  return /^[a-z]/.test(base) ? base : `c_${base}`.slice(0, 60);
}
