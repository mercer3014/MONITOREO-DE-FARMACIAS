const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/** Contraseña temporal de 14 caracteres, sin caracteres ambiguos. */
export function generarContrasena(largo = 14): string {
  const bytes = new Uint8Array(largo);
  crypto.getRandomValues(bytes);
  let salida = "";
  for (const byte of bytes) salida += ALFABETO[byte % ALFABETO.length]!;
  return salida;
}

export type FuerzaContrasena = {
  nivel: "vacia" | "insuficiente" | "debil" | "aceptable" | "fuerte";
  etiqueta: string;
  tramos: 0 | 1 | 2 | 3 | 4;
};

export function fuerzaContrasena(valor: string): FuerzaContrasena {
  if (!valor) return { nivel: "vacia", etiqueta: "Mínimo 10 caracteres.", tramos: 0 };
  if (valor.length < 10) {
    return { nivel: "insuficiente", etiqueta: "Mínimo 10 caracteres.", tramos: 1 };
  }
  let variedad = 0;
  if (/[a-z]/.test(valor)) variedad += 1;
  if (/[A-Z]/.test(valor)) variedad += 1;
  if (/\d/.test(valor)) variedad += 1;
  if (/[^A-Za-z0-9]/.test(valor)) variedad += 1;
  if (valor.length >= 14 && variedad >= 3) return { nivel: "fuerte", etiqueta: "Fuerte", tramos: 4 };
  if (valor.length >= 12 && variedad >= 2) {
    return { nivel: "aceptable", etiqueta: "Aceptable", tramos: 3 };
  }
  return { nivel: "debil", etiqueta: "Débil", tramos: 2 };
}

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
