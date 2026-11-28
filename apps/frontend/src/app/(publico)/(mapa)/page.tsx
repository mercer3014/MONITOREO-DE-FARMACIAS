import type { Metadata } from "next";
import { connection } from "next/server";
import { ExploradorMapa } from "@/components/farmacias/ExploradorMapa";
import { Cabecera } from "@/components/sitio/Cabecera";
import { EnlacesLegales } from "@/components/sitio/EnlacesLegales";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { registrarError } from "@/lib/registro";
import { obtenerCatalogos } from "@/services/catalogo.service";
import { obtenerColeccion } from "@/services/farmacia.service";

export const metadata: Metadata = {
  description:
    "Mapa de las farmacias relevadas en Santa Cruz de la Sierra: búsqueda por nombre, filtros por lo observado y ubicación de cada punto.",
  alternates: { canonical: "/" },
};

export default async function PaginaMapa() {
  await connection();
  const [coleccion, catalogos] = await Promise.all([
    obtenerColeccion().catch(registrarError),
    obtenerCatalogos().catch(registrarError),
  ]);

  return (
    <main id="contenido" tabIndex={-1} className="min-w-0 outline-none">
      {coleccion ? (
        <ExploradorMapa
          coleccion={coleccion}
          catalogos={catalogos ?? { caracteristicas: [], nivelesRiesgo: [] }}
        />
      ) : (
        <>
          <Cabecera />
          <div className="mx-auto max-w-xl px-4 py-12">
            <EstadoVacio
              nivelTitulo="h1"
              titulo="El mapa no se pudo cargar"
              accion={
                // Enlace normal: la navegación completa vuelve a pedir los datos.
                // eslint-disable-next-line @next/next/no-html-link-for-pages
                <a href="/" className="enlace-texto inline-flex min-h-11 items-center">
                  Volver a intentarlo
                </a>
              }
            >
              El servidor de datos no respondió, así que no hay puntos que mostrar. Inténtalo de
              nuevo en unos minutos.
            </EstadoVacio>
            <div className="flex justify-center">
              <EnlacesLegales />
            </div>
          </div>
        </>
      )}
    </main>
  );
}
