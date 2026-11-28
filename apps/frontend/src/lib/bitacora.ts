import type { EntradaBitacora } from "@farmacia/shared";

const FRASES: Record<string, string> = {
  "sesion.iniciar": "Inició sesión",
  "sesion.fallida": "Falló el inicio de sesión",
  "sesion.cerrar": "Cerró sesión",
  "sesion.cambiar_contrasena": "Cambió su contraseña",
  "usuario.crear": "Creó un usuario",
  "usuario.editar": "Editó un usuario",
  "usuario.desactivar": "Desactivó un usuario",
  "usuario.activar": "Activó un usuario",
  "usuario.restablecer_contrasena": "Restableció una contraseña",
  "usuario.desbloquear": "Desbloqueó un usuario",
  "rol.crear": "Creó un rol",
  "rol.editar": "Editó un rol",
  "rol.eliminar": "Eliminó un rol",
  "campo.crear": "Creó un campo adicional",
  "campo.editar": "Editó un campo adicional",
  "campo.desactivar": "Desactivó un campo adicional",
};

const FARMACIA: Record<string, string> = {
  crear: "Marcó la farmacia",
  actualizar: "Editó la farmacia",
  editar: "Editó la farmacia",
  eliminar: "Eliminó la farmacia",
};

const ENTIDADES: Record<string, string> = {
  farmacia: "Farmacia",
  usuario: "Usuario",
  rol: "Rol",
  campo: "Campo adicional",
  campo_adicional: "Campo adicional",
  sesion: "Sesión",
};

const SECRETO = /contrasena|password|hash|token|secreto|authorization/i;

export function fraseEntrada(entrada: Pick<EntradaBitacora, "accion" | "entidad" | "datos">): string {
  if (entrada.entidad === "farmacia") {
    const verbo = FARMACIA[entrada.accion];
    if (verbo) {
      const codigo = leerTexto(entrada.datos, "codigo");
      return codigo ? `${verbo} ${codigo}` : verbo;
    }
  }
  return FRASES[entrada.accion] ?? humanizar(entrada.accion);
}

/** Etiqueta del filtro de acciones, sin la entidad concreta. */
const FILTRO_FARMACIA: Record<string, string> = {
  crear: "Marcar farmacia",
  actualizar: "Editar farmacia",
  editar: "Editar farmacia",
  eliminar: "Eliminar farmacia",
};

export function fraseAccion(accion: string): string {
  return FRASES[accion] ?? FILTRO_FARMACIA[accion] ?? humanizar(accion);
}

export function etiquetaEntidad(entidad: string): string {
  return ENTIDADES[entidad] ?? humanizar(entidad);
}

export function nombreUsuarioBitacora(entrada: EntradaBitacora): string {
  if (entrada.usuario?.nombre) return entrada.usuario.nombre;
  return leerTexto(entrada.datos, "correo") ?? "Sin usuario";
}

/** Quita claves que podrían traer secretos antes de pintar el detalle. */
export function sinSecretos(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinSecretos);
  if (!esRegistro(valor)) return valor;
  const salida: Record<string, unknown> = {};
  for (const [clave, item] of Object.entries(valor)) {
    if (SECRETO.test(clave)) continue;
    salida[clave] = sinSecretos(item);
  }
  return salida;
}

export function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export function leerTexto(datos: unknown, clave: string): string | null {
  if (!esRegistro(datos)) return null;
  const directo = datos[clave];
  if (typeof directo === "string" && directo.trim()) return directo.trim();
  const despues = datos.despues;
  if (!esRegistro(despues)) return null;
  const anidado = despues[clave];
  return typeof anidado === "string" && anidado.trim() ? anidado.trim() : null;
}

function humanizar(accion: string): string {
  const texto = accion.replace(/[._]/g, " ").trim();
  if (!texto) return "Acción registrada";
  return texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1);
}
