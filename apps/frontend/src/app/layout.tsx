import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Big_Shoulders } from "next/font/google";
import type { ReactNode } from "react";
import { NOMBRE_COMPLETO, NOMBRE_SITIO, urlSitio } from "@/lib/config";
import "./globals.css";

/*
 * Next no tiene métricas de respaldo para estas dos familias: se declara la
 * pila de respaldo a mano.
 */

/* Titulares: condensada de rotulación urbana, con tamaño óptico. */
const titular = Big_Shoulders({
  variable: "--fuente-titular",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial Narrow", "sans-serif"],
});

/* Texto: diseñada por el Braille Institute para máxima legibilidad. */
const texto = Atkinson_Hyperlegible_Next({
  variable: "--fuente-texto",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Verdana", "sans-serif"],
});

const DESCRIPCION =
  "Registro en terreno de farmacias de Santa Cruz de la Sierra, parte de una investigación del Instituto de Investigación IIES JOM sobre el contrabando de medicamentos en Bolivia.";

export const metadata: Metadata = {
  metadataBase: new URL(urlSitio()),
  title: { default: NOMBRE_COMPLETO, template: `%s | ${NOMBRE_SITIO}` },
  description: DESCRIPCION,
  openGraph: {
    type: "website",
    locale: "es_BO",
    siteName: NOMBRE_SITIO,
    title: NOMBRE_COMPLETO,
    description: DESCRIPCION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function LayoutRaiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-BO" className={`${titular.variable} ${texto.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
