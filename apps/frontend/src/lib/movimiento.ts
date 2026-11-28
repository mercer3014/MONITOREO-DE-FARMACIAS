/**
 * Duraciones y curvas para `motion`. Son el equivalente en segundos de las
 * variables --duracion-* y --ease-* de globals.css.
 */
export const DURACION = { rapida: 0.14, media: 0.24, lenta: 0.42 } as const;

export const CURVA_SALIDA = [0.22, 1, 0.36, 1] as const;

export const RESORTE_HOJA = { type: "spring", stiffness: 420, damping: 42, mass: 0.9 } as const;
