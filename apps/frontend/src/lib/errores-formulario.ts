import type { ZodError } from "zod";

/** Mensajes de Zod en español, conservando los que el esquema ya trae escritos. */
export function erroresZod(error: ZodError): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const issue of error.issues) {
    const clave = String(issue.path[0] ?? "formulario");
    if (!mapa[clave]) mapa[clave] = mensajeIssue(issue);
  }
  return mapa;
}

function mensajeIssue(issue: ZodError["issues"][number]): string {
  if (!esMensajeIngles(issue.message)) return issue.message;
  switch (issue.code) {
    case "too_small":
      if (issue.origin === "string" && typeof issue.minimum === "number") {
        return issue.minimum <= 1 ? "Completa este campo." : `Mínimo ${issue.minimum} caracteres.`;
      }
      if (issue.origin === "array") return "Elige al menos una opción.";
      return "El valor es demasiado corto.";
    case "too_big":
      if (issue.origin === "string" && typeof issue.maximum === "number") {
        return `Máximo ${issue.maximum} caracteres.`;
      }
      return "El valor es demasiado largo.";
    case "invalid_format":
      if (issue.format === "email") return "El correo no es válido.";
      return "El formato no es válido.";
    case "invalid_value":
      return "Elige una opción válida.";
    default:
      return "Revisa este campo.";
  }
}

function esMensajeIngles(mensaje: string): boolean {
  return /^(Invalid|Too |Expected |Unrecognized|String must|Number must)/.test(mensaje);
}
