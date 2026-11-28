import type { ReactNode } from "react";
import { Cabecera } from "@/components/sitio/Cabecera";
import { PiePagina } from "@/components/sitio/PiePagina";

/** Páginas de lectura: cabecera mínima, contenido y pie. El mapa queda fuera de este grupo. */
export default function LayoutPaginas({ children }: { children: ReactNode }) {
  return (
    <>
      <Cabecera />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <PiePagina />
    </>
  );
}
