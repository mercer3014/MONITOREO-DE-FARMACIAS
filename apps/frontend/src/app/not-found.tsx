import type { Metadata } from "next";
import { Cabecera } from "@/components/sitio/Cabecera";
import { PiePagina } from "@/components/sitio/PiePagina";
import { EnlaceBoton } from "@/components/ui/Boton";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <>
      <Cabecera />
      <main
        id="contenido"
        className="sobre-marino relative flex flex-1 items-center overflow-hidden bg-marino-900 px-4 py-20 text-blanco sm:px-8"
      >
        {/* Anillos de la ciudad, el motivo del isotipo. */}
        <svg
          viewBox="0 0 400 400"
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-40 size-[34rem] text-marino-700"
          fill="none"
          stroke="currentColor"
        >
          {[40, 80, 120, 160, 198].map((r) => (
            <circle key={r} cx="200" cy="200" r={r} />
          ))}
        </svg>
        <div className="relative mx-auto flex w-full max-w-pagina flex-col items-start gap-5">
          <h1 className="max-w-[14ch] text-titulo-1 font-extrabold">
            Esta página no está en el mapa
          </h1>
          <p className="max-w-[48ch] text-lg text-gris-200">
            La dirección no existe o cambió. Abre el mapa para buscar la farmacia.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <EnlaceBoton href="/" tamano="grande">
              Abrir el mapa
            </EnlaceBoton>
          </div>
        </div>
      </main>
      <PiePagina />
    </>
  );
}
