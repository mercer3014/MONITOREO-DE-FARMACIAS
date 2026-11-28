import type { ReactNode } from "react";

/** El mapa ocupa toda la pantalla; la cabecera la ponen las páginas de lectura. */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only rounded-control bg-marino-900 text-sm font-semibold text-blanco focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-3"
      >
        Saltar al contenido
      </a>
      {children}
    </>
  );
}
