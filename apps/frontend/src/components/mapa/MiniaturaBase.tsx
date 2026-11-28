import type { IdBase } from "./tipos";

/** Colores de cada cartografía, para reconocer el mapa antes de elegirlo. */
const PLANOS = {
  claro: {
    fondo: "#f2f3f0",
    manzana: "#eaebe8",
    calle: "#ffffff",
    avenida: "#ffffff",
    borde: "#d6d8d4",
    agua: "#c9d2d8",
    parque: "#e1e6de",
  },
  "estilo-google": {
    fondo: "#f5f5f5",
    manzana: "#eeeeee",
    calle: "#ffffff",
    avenida: "#8ea4c8",
    borde: "#dadce0",
    agua: "#aadaff",
    parque: "#c8e6c9",
  },
  calles: {
    fondo: "#f4f4f2",
    manzana: "#e2e2df",
    calle: "#ffffff",
    avenida: "#fcc779",
    borde: "#c9c9c6",
    agua: "#9ebdea",
    parque: "#cfe5bb",
  },
} as const;

/** Dibujo esquemático (no es una captura): río, parque, manzanas y una avenida. */
export function MiniaturaBase({ base }: { base: IdBase }) {
  if (base === "satelite") {
    return (
      <svg viewBox="0 0 96 56" aria-hidden="true" className="block h-auto w-full">
        <rect width="96" height="56" fill="#46573a" />
        <path d="M0 40 C20 34 34 50 52 56 H0 Z" fill="#2c4654" />
        <rect x="62" y="4" width="30" height="20" fill="#2f4529" />
        <path d="M0 30 L96 20" stroke="#9c978c" strokeWidth="5" />
        <path d="M38 0 L46 56" stroke="#8c877d" strokeWidth="3" />
        <g fill="#b3a999">
          <rect x="6" y="6" width="12" height="9" />
          <rect x="22" y="9" width="9" height="11" />
          <rect x="52" y="32" width="14" height="9" />
        </g>
        <g fill="#8a6a58">
          <rect x="8" y="18" width="10" height="7" />
          <rect x="72" y="30" width="11" height="12" />
          <rect x="54" y="44" width="10" height="8" />
        </g>
      </svg>
    );
  }

  const plano = PLANOS[base === "google" ? "estilo-google" : base];
  return (
    <svg viewBox="0 0 96 56" aria-hidden="true" className="block h-auto w-full">
      <rect width="96" height="56" fill={plano.fondo} />
      <path d="M0 40 C20 34 34 50 52 56 H0 Z" fill={plano.agua} />
      <rect x="62" y="4" width="30" height="16" fill={plano.parque} />
      <g fill={plano.manzana}>
        <rect x="5" y="5" width="28" height="18" />
        <rect x="45" y="36" width="22" height="16" />
        <rect x="72" y="32" width="19" height="20" />
      </g>
      <g stroke={plano.borde} strokeWidth="5">
        <path d="M39 0 L44 56" />
        <path d="M0 44 L96 25" />
      </g>
      <g stroke={plano.calle} strokeWidth="3">
        <path d="M39 0 L44 56" />
        <path d="M0 44 L96 25" />
      </g>
      <path d="M0 29 L96 23" stroke={plano.borde} strokeWidth="8" />
      <path d="M0 29 L96 23" stroke={plano.avenida} strokeWidth="6" />
      {/* El mapa oficial de Google se distingue por su marcador. */}
      {base === "google" ? <circle cx="68" cy="26" r="6" fill="#0b1f3a" stroke="#ffffff" strokeWidth="2" /> : null}
    </svg>
  );
}
